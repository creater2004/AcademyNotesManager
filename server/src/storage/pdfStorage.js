import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import mongoose from 'mongoose';

const { GridFSBucket } = mongoose.mongo;

const bucketName = 'academyPdfs';
const legacyUploadDir = path.resolve(process.env.UPLOAD_DIR || 'private_uploads');

export function getPdfBucket() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error('MongoDB must be connected before accessing PDF storage');
  }
  return new GridFSBucket(mongoose.connection.db, { bucketName });
}

export function storePdf(buffer, filename, metadata = {}) {
  return new Promise((resolve, reject) => {
    const uploadStream = getPdfBucket().openUploadStream(filename, { metadata });
    uploadStream.once('error', reject);
    uploadStream.once('finish', () => resolve(uploadStream.id));
    uploadStream.end(buffer);
  });
}

export function deletePdf(fileId) {
  return getPdfBucket().delete(fileId);
}

export async function migrateLegacyPdfs(Note) {
  const bucket = getPdfBucket();
  const notes = await Note.find({ fileId: { $exists: false } });
  let migrated = 0;
  let unavailable = 0;

  for (const note of notes) {
    const filepath = path.join(legacyUploadDir, note.storageName);
    if (!fs.existsSync(filepath)) {
      unavailable += 1;
      continue;
    }

    const uploadStream = bucket.openUploadStream(note.storageName, {
      metadata: { originalName: note.originalName || note.storageName },
    });
    await pipeline(fs.createReadStream(filepath), uploadStream);
    const fileId = uploadStream.id;

    const result = await Note.updateOne(
      { _id: note._id, fileId: { $exists: false } },
      { $set: { fileId } },
    );
    if (result.modifiedCount) {
      migrated += 1;
    } else {
      await bucket.delete(fileId);
    }
  }

  if (migrated) console.info(`[PDF storage] Migrated ${migrated} legacy PDF(s) to MongoDB GridFS`);
  if (unavailable) {
    console.warn(`[PDF storage] ${unavailable} legacy PDF(s) were not found on disk and could not be migrated`);
  }
}
