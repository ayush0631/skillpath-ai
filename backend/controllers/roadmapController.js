import { writeGoal } from '../services/goalWrites.js';
import Roadmap from '../models/Roadmap.js';
import Progress from '../models/Progress.js';
import Profile from '../models/Profile.js';
import { generateRoadmapWithAI } from '../services/aiService.js';

export const getMyRoadmap = async (req, res) => {
  const roadmap = await Roadmap.findOne({ user: req.user._id }).sort({ createdAt: -1 });
  if (roadmap) {
    res.json({ roadmap });
  } else {
    res.status(404);
    throw new Error('Roadmap not found');
  }
};

export const getMyRoadmaps = async (req, res) => {
  const roadmaps = await Roadmap.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ roadmaps });
};

export const getRoadmapById = async (req, res) => {
  const roadmap = await Roadmap.findOne({ _id: req.params.id, user: req.user._id });
  if (roadmap) {
    res.json({ roadmap });
  } else {
    res.status(404);
    throw new Error('Roadmap not found');
  }
};

export const regenerateRoadmap = async (req, res) => {
  const { roadmapId, revision } = req.body;
  const user = req.user._id;
  const current = roadmapId
    ? await Roadmap.findOne({ _id: roadmapId, user })
    : await Roadmap.findOne({ user }).sort({ createdAt: -1 });
  if (!current) return res.status(404).json({ message: 'Roadmap not found' });
  const progress = await Progress.findOne({ user, roadmap: current._id });
  if (!progress || (revision != null && revision !== current.__v)) {
    return res.status(409).json({ message: 'Roadmap changed. Reload before regenerating.' });
  }

  const data = await generateRoadmapWithAI(current.goal, current.level, current.weeklyHours || 5);
  if (!data?.aiGenerated) {
    return res.status(503).json({ message: 'Could not generate a replacement. Your roadmap is unchanged.' });
  }
  const conflict = 'Roadmap or progress changed. Reload before regenerating.';
  const result = await writeGoal(async session => {
    const roadmap = await Roadmap.findOneAndUpdate(
      { _id: current._id, user, __v: current.__v },
      { $set: data, $inc: { __v: 1 } },
      { session, new: true, runValidators: true }
    );
    if (!roadmap) return null;
    try {
      const reset = await Progress.findOneAndUpdate(
        { _id: progress._id, user, __v: progress.__v },
        { $set: { completedSteps: [], percentComplete: 0, lastActive: null, streak: 0 }, $inc: { __v: 1 } },
        { session, new: true }
      );
      if (!reset) throw new Error(conflict);
      return { roadmap, progress: reset };
    } catch (error) {
      if (!session) {
        await Roadmap.replaceOne({ _id: current._id, user, __v: roadmap.__v }, current.toObject());
      }
      throw error;
    }
  }).catch(error => {
    if (error.message === conflict) return null;
    throw error;
  });

  if (!result) return res.status(409).json({ message: conflict });
  res.json(result);
};

export const deleteRoadmap = async (req, res) => {
  const roadmap = await Roadmap.findOne({ _id: req.params.id, user: req.user._id });

  if (!roadmap) {
    res.status(404);
    throw new Error('Roadmap not found');
  }

  await Promise.all([
    Progress.deleteMany({ user: req.user._id, roadmap: roadmap._id }),
    Profile.deleteOne({ _id: roadmap.profile, user: req.user._id }),
    Roadmap.deleteOne({ _id: roadmap._id }),
  ]);

  res.json({ message: 'Goal deleted', roadmapId: roadmap._id });
};
