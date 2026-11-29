import mongoose from 'mongoose';
export default mongoose.model('Note', new mongoose.Schema({
  title: { type: String, required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  storageName: { type: String, required: true },
  fileId: { type: mongoose.Schema.Types.ObjectId },
  originalName: String,
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isPublished: { type: Boolean, default: true }
}, { timestamps: true }));
