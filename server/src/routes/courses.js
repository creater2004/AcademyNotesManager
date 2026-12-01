import { Router } from 'express';
import Course from '../models/Course.js';
import asyncHandler from '../middleware/asyncHandler.js';
const router = Router();
router.get('/', asyncHandler(async (_,res) => res.json(await Course.find({ isActive:true }).select('courseName description parts'))));
export default router;
