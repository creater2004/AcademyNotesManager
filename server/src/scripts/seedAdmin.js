import 'dotenv/config';
import mongoose from 'mongoose';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import User from '../models/User.js';
import { configureMongoDns } from '../config/mongoDns.js';

export async function seedAdmin({
  env = process.env,
  database = mongoose,
  userModel = User,
  dryRun = false,
  logger = console,
  configureDns = configureMongoDns,
} = {}) {
  const mongoUri = env.MONGO_URI?.trim();
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!mongoUri) throw new Error('MONGO_URI is required');
  if (!email) throw new Error('ADMIN_EMAIL is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address');
  }

  configureDns(env);

  try {
    await database.connect(mongoUri);
    if (dryRun) {
      const existingUser = await userModel
        .findOne({ email })
        .select('name role status');
      logger.info([
        'Dry run: no changes made.',
        `Target email: ${email}`,
        'Proposed role/status: admin/approved',
        `Account: ${existingUser ? 'existing user' : 'would be created'}`,
        ...(existingUser ? [`Current name: ${existingUser.name}`] : []),
      ].join('\n'));
      return;
    }

    await userModel.findOneAndUpdate(
      { email },
      {
        $set: {
          role: 'admin',
          status: 'approved',
        },
        $setOnInsert: {
          email,
          name: 'Academy Admin',
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
    logger.info('Admin account configured successfully');
  } finally {
    if (database.connection.readyState !== 0) {
      await database.disconnect();
    }
  }
}

const invokedFile = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : null;
if (import.meta.url === invokedFile) {
  seedAdmin({ dryRun: process.argv.includes('--dry-run') }).catch((error) => {
    console.error('Admin seeding failed:', error);
    process.exitCode = 1;
  });
}
