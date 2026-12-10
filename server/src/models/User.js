import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  nudgeThreshold: {
    type: Number,
    default: 5,
    min: 1,
    max: 100,
  },
  paused: {
    type: Boolean,
    default: false,
  },
  domainDenylist: {
    type: [String],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const User = mongoose.model('User', userSchema);
