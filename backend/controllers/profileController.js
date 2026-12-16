import { createHash } from 'node:crypto';
import { writeGoal } from '../services/goalWrites.js';
import Profile from '../models/Profile.js';
import Roadmap from '../models/Roadmap.js';
import Progress from '../models/Progress.js';
import { generateRoadmapWithAI } from '../services/aiService.js';

export const createProfile = async (req, res) => {
  const { learningGoal, currentLevel, weeklyHours } = req.body;
  const user = req.user._id;
  if (typeof learningGoal !== 'string' || !learningGoal.trim() ||
      !Number.isFinite(Number(weeklyHours)) || Number(weeklyHours) <= 0) {
    return res.status(400).json({ message: 'Provide a learning goal and positive weekly hours' });
  }
  const profile = new Profile({ user, learningGoal: learningGoal.trim(), currentLevel, weeklyHours });
  await profile.validate();
  const submissionKey = createHash('sha256').update(JSON.stringify([
    user, profile.learningGoal.toLowerCase(), currentLevel, profile.weeklyHours, req.get('Idempotency-Key')
  ])).digest('hex');
  profile.submissionKey = submissionKey;
  await Profile.init();

  const existingGoal = async () => {
    const existing = await Profile.findOne({ user, submissionKey });
    if (!existing) return false;
    const plan = await Roadmap.findOne({ user, profile: existing._id });
    const initial = plan && await Progress.findOne({ user, roadmap: plan._id });
    if (!initial) {
      res.status(409).json({ message: 'Goal creation in progress. Please retry.' });
    } else {
      res.json({ profile: existing, roadmap: plan, progress: initial });
    }
    return true;
  };
  if (await existingGoal()) return;

  const data = await generateRoadmapWithAI(profile.learningGoal, currentLevel, profile.weeklyHours);
  if (!data) return res.status(502).json({ message: 'Incomplete roadmap. Please try again.' });
  const roadmap = new Roadmap({ user, profile: profile._id, ...data });
  const progress = new Progress({ user, roadmap: roadmap._id });
  await roadmap.validate();
  await progress.validate();

  try {
    await writeGoal(async session => {
      await profile.save({ session });
      try {
        await roadmap.save({ session });
        await progress.save({ session });
      } catch (error) {
        if (!session) {
          await Progress.deleteOne({ _id: progress._id });
          await Roadmap.deleteOne({ _id: roadmap._id });
          await Profile.deleteOne({ _id: profile._id });
        }
        throw error;
      }
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.submissionKey && await existingGoal()) return;
    throw error;
  }

  res.status(201).json({ profile: profile.toObject({ useProjection: true }), roadmap, progress });
};

export const getProfile = async (req, res) => {
  const profile = await Profile.findOne({ user: req.user._id }).sort({ createdAt: -1 });
  if (profile) {
    res.json({ profile });
  } else {
    res.status(404);
    throw new Error('Profile not found');
  }
};

export const getProfiles = async (req, res) => {
  const profiles = await Profile.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ profiles });
};
