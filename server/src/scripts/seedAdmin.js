import dotenv from 'dotenv'; dotenv.config();
import mongoose from 'mongoose';
import User from '../models/User.js';
await mongoose.connect(process.env.MONGO_URI);
const email=(process.env.ADMIN_EMAIL||'').toLowerCase();
if(!email) throw new Error('Set ADMIN_EMAIL in .env');
await User.findOneAndUpdate({email},{email,name:'Academy Admin',role:'admin',status:'approved'},{upsert:true,new:true});
console.log('Admin email configured:',email);
await mongoose.disconnect();
