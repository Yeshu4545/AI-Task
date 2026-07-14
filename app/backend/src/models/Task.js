const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    operation: { type: String, enum: ['uppercase', 'lowercase', 'reverse', 'wordcount'], required: true },
    input: { type: String, required: true },
    status: { type: String, enum: ['pending', 'running', 'success', 'failed'], default: 'pending' },
    result: { type: String, default: '' },
    logs: [{ type: String }],
    errorMessage: { type: String, default: '' },
  },
  { timestamps: true }
);

taskSchema.index({ userId: 1, status: 1, createdAt: -1 });

taskSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Task', taskSchema);
