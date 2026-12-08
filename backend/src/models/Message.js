const mongoose = require('mongoose');
const { ROLES } = require('../config/constants');

const messageSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    senderRole: {
      type: String,
      enum: [ROLES.CITIZEN, ROLES.WORKER],
      required: true,
    },
    message: {
      type: String,
      required: [true, 'Message text is required'],
      trim: true,
      minlength: [1, 'Message cannot be empty'],
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

messageSchema.index({ complaintId: 1, createdAt: 1 });
messageSchema.index({ complaintId: 1, senderId: 1, readAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
