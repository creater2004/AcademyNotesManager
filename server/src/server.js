import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import app from './app.js';

const port = process.env.PORT || 5000;
if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing');
await mongoose.connect(process.env.MONGO_URI);
console.log('MongoDB connected');
app.listen(port, () => console.log(`API listening on ${port}`));
