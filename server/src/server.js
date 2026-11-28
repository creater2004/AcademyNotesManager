import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';

async function startServer() {
  const port = Number(process.env.PORT) || 5000;
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) throw new Error('MONGO_URI is required');

  await mongoose.connect(mongoUri);
  console.log('MongoDB connected');
  mongoose.connection.on('error', (error) => {
    console.error('MongoDB connection error:', error);
  });

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`API listening on 0.0.0.0:${port}`);
  });
  server.on('error', (error) => {
    console.error('HTTP server failed:', error);
    process.exitCode = 1;
  });
}

startServer().catch((error) => {
  console.error('Application startup failed:', error);
  process.exitCode = 1;
});
