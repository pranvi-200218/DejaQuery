import mongoose from 'mongoose';

const clusterSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  clientId: {
    type: String,
    required: true,
  },
  canonical: {
    type: String,
    required: true,
    trim: true,
  },
  tokens: {
    type: [String],
    default: [],
  },
  count: {
    type: Number,
    default: 1,
    min: 0,
  },
  daysSeen: {
    type: [String],
    default: [],
  },
  lastSeen: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ['tracking', 'nudged', 'sheeted', 'snoozed', 'ignored'],
    default: 'tracking',
  },
  snoozeUntil: {
    type: Date,
    default: null,
  },
  deleted: {
    type: Boolean,
    default: false,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

clusterSchema.index({ userId: 1, clientId: 1 }, { unique: true });

export const Cluster = mongoose.model('Cluster', clusterSchema);
