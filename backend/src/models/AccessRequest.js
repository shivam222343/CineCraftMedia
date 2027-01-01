import mongoose from 'mongoose';

const accessRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      default: 'New Admin Candidate',
      trim: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    source: {
      type: String,
      default: 'portal_request',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    requestedRole: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
    },
    assignedRole: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
    },
    read: {
      type: Boolean,
      default: false,
    },
    approvedBy: {
      type: String,
      default: '',
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const AccessRequest = mongoose.model('AccessRequest', accessRequestSchema);
