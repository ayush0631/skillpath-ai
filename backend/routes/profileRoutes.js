import express from 'express';
import { createProfile, getProfile, getProfiles } from '../controllers/profileController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createProfile);
router.get('/', protect, getProfiles);
router.get('/me', protect, getProfile);

export default router;
