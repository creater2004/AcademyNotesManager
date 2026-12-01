import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';
import User from '../models/User.js';

async function seedAdmin() {
  const mongoUri = process.env.MONGO_URI?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!mongoUri) throw new Error('MONGO_URI is required');
  if (!email) throw new Error('ADMIN_EMAIL is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address');
  }

  const dnsServers = process.env.MONGO_DNS_SERVERS
    ?.split(',')
    .map((server) => server.trim())
    .filter(Boolean);
  if (dnsServers?.length) dns.setServers(dnsServers);

  try {
    await mongoose.connect(mongoUri);
    await User.findOneAndUpdate(
      { email },
      {
        $set: {
          email,
          name: 'Academy Admin',
          role: 'admin',
          status: 'approved',
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    );
    console.log('Admin account configured successfully');
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

seedAdmin().catch((error) => {
  console.error('Admin seeding failed:', error);
  process.exitCode = 1;
});
