const express = require('express');
const mongoose = require('mongoose');
const Redis = require('ioredis');
const Task = require('../models/Task');
const { authenticateToken } = require('../utils/auth');

const router = express.Router();
const redis = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');
redis.on('error', (error) => console.error('Redis error:', error.message));

router.get('/', authenticateToken, async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Database unavailable. Start MongoDB on localhost:27017 or set MONGODB_URI.' });
    }
    const tasks = await Task.find({ userId: req.user.sub }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateToken, async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Database unavailable. Start MongoDB on localhost:27017 or set MONGODB_URI.' });
    }
    const { operation, input } = req.body;
    if (!operation || !input) {
      return res.status(400).json({ message: 'Operation and input are required' });
    }
    const task = await Task.create({ userId: req.user.sub, operation, input, status: 'pending' });
    try {
      await redis.lpush('task_queue', JSON.stringify({ taskId: task._id.toString() }));
      task.logs = ['Task queued to Redis'];
      await task.save();
      res.status(201).json(task);
    } catch (queueError) {
      task.status = 'failed';
      task.errorMessage = `Queue publish failed: ${queueError.message}`;
      task.logs = ['Task queued to Redis failed'];
      await task.save();
      return res.status(503).json({ message: 'Task could not be queued. Redis may be unavailable.', error: queueError.message });
    }
  } catch (error) {
    next(error);
  }
});

router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Database unavailable. Start MongoDB on localhost:27017 or set MONGODB_URI.' });
    }
    const task = await Task.findOne({ _id: req.params.id, userId: req.user.sub });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    res.json(task);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
