const mongoose = require('mongoose');
const { COMPLAINT_STATUSES } = require('../config/constants');

const activityLogSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    previousStatus: {
      type: String,
      enum: [...COMPLAINT_STATUSES, null],
      default: null,
    },
    newStatus: {
      type: String,
      enum: COMPLAINT_STATUSES,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

activityLogSchema.index({ complaintId: 1, createdAt: 1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
