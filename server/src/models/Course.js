import mongoose from 'mongoose';
export default mongoose.model('Course', new mongoose.Schema({
  courseName: { type: String, required: true, unique: true },
  description: String,
  parts: [{
    name: { type: String, required: true, trim: true, maxlength: 100 }
  }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true }));
