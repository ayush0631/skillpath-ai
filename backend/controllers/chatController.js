import ChatHistory from '../models/ChatHistory.js';
import crypto from 'crypto';
import { chatWithAI } from '../services/aiService.js';

export const handleChatMessage = async (req, res) => {
  const { message, sessionId, newSessionId } = req.body;

  if (!message) {
    res.status(400);
    throw new Error('Message is required');
  }

  let chatSession;
  let activeSessionId = sessionId;

  if (!activeSessionId) {
    if (newSessionId !== undefined && (typeof newSessionId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(newSessionId))) {
      res.status(400);
      throw new Error('Invalid new chat ID');
    }
    activeSessionId = newSessionId ?? crypto.randomUUID();
    chatSession = await ChatHistory.create({
      user: req.user._id,
      sessionId: activeSessionId,
      messages: [{ role: 'assistant', content: "Hi! I'm SkillPath AI 🤖 Ask me anything about your learning journey!" }]
    });
  } else {
    chatSession = await ChatHistory.findOne({ sessionId: activeSessionId, user: req.user._id });
    if (!chatSession) {
      res.status(404);
      throw new Error('Chat session not found');
    }
  }

  const last = chatSession.messages.at(-1);
  if (last?.role !== 'user' || last.content !== message) {
    chatSession.messages.push({ role: 'user', content: message });
    await chatSession.save();
  }

  const contextMessages = chatSession.messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
  let aiReplyContent;
  try {
    aiReplyContent = await chatWithAI(contextMessages);
  } catch {
    return res.status(503).json({ sessionId: activeSessionId, message: 'Question saved. Retry for a reply.' });
  }

  chatSession.messages.push({ role: 'assistant', content: aiReplyContent });
  await chatSession.save();

  res.json({
    reply: aiReplyContent,
    sessionId: activeSessionId
  });
};

export const getChatHistory = async (req, res) => {
  const sessions = await ChatHistory.find({ user: req.user._id })
    .select('sessionId updatedAt')
    .slice('messages', 2)
    .sort({ updatedAt: -1 })
    .lean();

  res.json({ sessions: sessions.map(({ _id, sessionId, updatedAt, messages }) => ({
    _id, sessionId, updatedAt,
    title: messages?.find(m => m.role === 'user')?.content.slice(0, 64)
  })) });
};

export const getChatSession = async (req, res) => {
  const session = await ChatHistory.findOne({ sessionId: req.params.id, user: req.user._id });
  if (session) {
    res.json({ session });
  } else {
    res.status(404);
    throw new Error('Session not found');
  }
};
