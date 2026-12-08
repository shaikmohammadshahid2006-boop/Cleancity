const mongoose = require('mongoose');
const crypto = require('crypto');
const { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } = require('../config/constants');

const completionImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      enum: ['before', 'after', 'proof'],
      default: 'proof',
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintCode: {
      type: String,
      unique: true,
      index: true,
    },
    citizenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedWorkerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: [true, 'Complaint category is required'],
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    complaintImage: {
      type: String,
      required: [true, 'Complaint photograph is required'],
      trim: true,
    },
    completionImages: {
      type: [completionImageSchema],
      default: [],
    },
    location: {
      latitude: {
        type: Number,
        required: [true, 'Latitude is required'],
        min: [-90, 'Invalid latitude'],
        max: [90, 'Invalid latitude'],
      },
      longitude: {
        type: Number,
        required: [true, 'Longitude is required'],
        min: [-180, 'Invalid longitude'],
        max: [180, 'Invalid longitude'],
      },
      address: {
        type: String,
        trim: true,
        maxlength: [500, 'Address cannot exceed 500 characters'],
        default: '',
      },
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Pending Assignment',
      index: true,
    },
    completionNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Completion notes cannot exceed 2000 characters'],
      default: '',
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ citizenId: 1, createdAt: -1 });
complaintSchema.index({ assignedWorkerId: 1, status: 1, updatedAt: -1 });
complaintSchema.index({ status: 1, updatedAt: 1 });
complaintSchema.index({ createdAt: -1 });

complaintSchema.pre('validate', function generateCode(next) {
  if (!this.complaintCode) {
    const year = new Date().getFullYear();
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    this.complaintCode = `CC-${year}-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('Complaint', complaintSchema);
