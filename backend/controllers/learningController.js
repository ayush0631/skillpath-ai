import { generateStepLesson, generateStepQuiz } from '../services/aiService.js';

export const getStepLesson = async (req, res) => {
  const { topic, description } = req.body;

  if (!topic) {
    res.status(400);
    throw new Error('Topic is required');
  }

  const lesson = await generateStepLesson(topic, description || '');
  if (!lesson) return res.status(503).json({ message: 'Lesson unavailable. Please try again.' });
  res.json({ lesson });
};

export const getStepQuiz = async (req, res) => {
  const { topic, description } = req.body;

  if (!topic) {
    res.status(400);
    throw new Error('Topic is required');
  }

  const quiz = await generateStepQuiz(topic, description || '');

  if (!quiz) {
    res.status(503);
    throw new Error('Failed to generate quiz');
  }

  res.json({ quiz });
};
