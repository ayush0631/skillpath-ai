import Roadmap from '../models/Roadmap.js';
import Progress from '../models/Progress.js';

async function sendProgress(res, user, progress) {
  if (!progress) return res.status(404).json({ message: 'Progress record not found' });
  const roadmap = await Roadmap.findOne({ _id: progress.roadmap, user });
  if (!roadmap) return res.status(404).json({ message: 'Roadmap not found' });
  progress.updatePercent(roadmap);
  res.json({ progress });
}

export const getMyProgress = async (req, res) => {
  const user = req.user._id;
  const progress = await Progress.findOne({ user }).sort({ updatedAt: -1 });
  return sendProgress(res, user, progress);
};

export const getProgressByRoadmap = async (req, res) => {
  const user = req.user._id;
  const progress = await Progress.findOne({ user, roadmap: req.params.roadmapId });
  return sendProgress(res, user, progress);
};

async function applyStepChange(progress, roadmap, stepNumber, completed) {
  if (completed) {
    if (!progress.completedSteps.includes(stepNumber)) {
      progress.completedSteps.push(stepNumber);
      progress.recordCompletion();
    }
  } else {
    progress.completedSteps = progress.completedSteps.filter(s => s !== stepNumber);
  }

  progress.updatePercent(roadmap);
  if (progress.__v === undefined) progress.$where = { __v: null };
  await progress.save();
}

export const updateStepProgress = async (req, res) => {
  const { stepNumber, completed, roadmapId } = req.body;

  if (!Number.isSafeInteger(stepNumber) || typeof completed !== 'boolean') {
    return res.status(400).json({ message: 'Expected a step number and completion flag' });
  }

  let progress = roadmapId
    ? await Progress.findOne({ user: req.user._id, roadmap: roadmapId })
    : await Progress.findOne({ user: req.user._id }).sort({ updatedAt: -1 });

  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (!progress) {
      res.status(404);
      throw new Error('Progress record not found');
    }

    const roadmap = await Roadmap.findOne({ _id: progress.roadmap, user: req.user._id });
    if (!roadmap) return res.status(404).json({ message: 'Roadmap not found' });
    if (req.body.revision != null && req.body.revision !== roadmap.__v) {
      return res.status(409).json({ message: 'Roadmap changed. Reload before marking a step.' });
    }
    if (!roadmap.steps.some(step => step.stepNumber === stepNumber)) {
      return res.status(400).json({ message: 'Step does not belong to this roadmap' });
    }

    try {
      await applyStepChange(progress, roadmap, stepNumber, completed);
      return res.json({ progress });
    } catch (error) {
      if (error.name !== 'VersionError') throw error;
      if (attempt === maxAttempts) {
        return res.status(409).json({
          message: 'Progress changed during the update. Please retry.'
        });
      }
      progress = await Progress.findOne({ _id: progress._id, user: req.user._id });
    }
  }
};
