import express from 'express';
import { getMyRoadmap, getMyRoadmaps, getRoadmapById, regenerateRoadmap, deleteRoadmap } from '../controllers/roadmapController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/me', protect, getMyRoadmap);
router.get('/', protect, getMyRoadmaps);
router.post('/regenerate', protect, regenerateRoadmap);
router.get('/:id', protect, getRoadmapById);
router.delete('/:id', protect, deleteRoadmap);

export default router;