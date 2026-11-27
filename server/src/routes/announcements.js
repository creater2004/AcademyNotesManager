import { Router } from 'express';
import Announcement from '../models/Announcement.js';
import { requireAuth, requireApproved } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireApproved);

router.get('/', async (req, res) => {
  const audience = req.user.role === 'admin'
    ? {}
    : { $or: [{ courseId: null }, { courseId: req.user.selectedCourse }] };
  const announcements = await Announcement.find({ isVisible: true, ...audience })
    .populate('courseId', 'courseName')
    .sort({ isHighlighted: -1, createdAt: -1 });
  res.json(announcements);
});

export default router;
