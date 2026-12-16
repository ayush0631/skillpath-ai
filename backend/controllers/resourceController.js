import Resource from '../models/Resource.js';

const literal = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getResources = async (req, res) => {
  const { type, topic, search } = req.query;

  const query = {};
  if (type) query.type = type;
  if (topic) query.topic = { $regex: literal(topic), $options: 'i' };
  if (search) query.title = { $regex: literal(search), $options: 'i' };

  const resources = await Resource.find(query).sort({ createdAt: -1 });
  res.json({ resources });
};
