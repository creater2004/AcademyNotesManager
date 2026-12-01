import 'dotenv/config';
import mongoose from 'mongoose';
import Course from '../models/Course.js';
import { configureMongoDns } from '../config/mongoDns.js';

const courseNames = ['Digital Marketing', 'Performance Marketing'];

async function seedCourses() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');

  configureMongoDns();
  await mongoose.connect(process.env.MONGO_URI);
  for (const courseName of courseNames) {
    await Course.findOneAndUpdate(
      { courseName: { $regex: `^${courseName}$`, $options: 'i' } },
      { $setOnInsert: { courseName }, $set: { isActive: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    console.log(`Course available: ${courseName}`);
  }
}

seedCourses()
  .catch((error) => {
    console.error('Course seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
