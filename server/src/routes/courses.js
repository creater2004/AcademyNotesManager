import { Router } from 'express';
import Course from '../models/Course.js';
const router = Router();
router.get('/', async (_,res) => res.json(await Course.find({ isActive:true }).select('courseName description')));
export default router;
