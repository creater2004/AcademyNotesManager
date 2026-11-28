import mongoose from 'mongoose';
const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true },
  deviceId: { type: String, required: true },
  tokenHash: String,
  lastActive: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true }
}, { timestamps: true });

export default mongoose.model('Session', sessionSchema);
