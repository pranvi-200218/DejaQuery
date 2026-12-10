import mongoose from 'mongoose';

const cheatSheetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  clusterClientId: {
    type: String,
    default: null,
  },
  clientId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  bodyMd: {
    type: String,
    required: true,
  },
  tags: {
    type: [String],
    default: [],
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  deleted: {
    type: Boolean,
    default: false,
  },
});

cheatSheetSchema.index({ userId: 1, clientId: 1 }, { unique: true });

export const CheatSheet = mongoose.model('CheatSheet', cheatSheetSchema);
