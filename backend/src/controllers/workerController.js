const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { uploadImageBuffer } = require('../services/storageService');
const AppError = require('../utils/AppError');

async function getWorkerDashboard(req, res, next) {
  try {
    const workerId = req.user._id;

    const [assignedTasks, unreadNotifications] = await Promise.all([
      Complaint.find({ assignedWorkerId: workerId })
        .populate('citizenId', 'name phone')
        .sort({ updatedAt: -1 })
        .lean(),
      Notification.countDocuments({ recipientId: workerId, isRead: false }),
    ]);

    const stats = {
      totalAssigned: assignedTasks.length,
      pendingStart: assignedTasks.filter((t) => t.status === 'Assigned').length,
      inProgress: assignedTasks.filter((t) => t.status === 'In Progress').length,
      completed: assignedTasks.filter((t) => ['Completed', 'Verified'].includes(t.status)).length,
      unreadNotifications,
    };

    return res.json({
      success: true,
      stats,
      recentTasks: assignedTasks.slice(0, 6),
    });
  } catch (error) {
    return next(error);
  }
}

async function getAssignedTasks(req, res, next) {
  try {
    const { status, scope } = req.query;
    const filter = { assignedWorkerId: req.user._id };

    if (status) {
      filter.status = status;
    } else if (scope === 'history') {
      filter.status = { $in: ['Completed', 'Verified'] };
    } else if (scope === 'active') {
      filter.status = { $in: ['Assigned', 'In Progress'] };
    }

    const tasks = await Complaint.find(filter)
      .populate('citizenId', 'name phone')
      .sort({ updatedAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    return next(error);
  }
}

async function uploadCompletionProof(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return next(new AppError('Complaint not found', 404));
    }

    if (
      !complaint.assignedWorkerId ||
      complaint.assignedWorkerId.toString() !== req.user._id.toString()
    ) {
      return next(new AppError('You can only upload proof for tasks assigned to you', 403));
    }

    if (!['Assigned', 'In Progress', 'Completed'].includes(complaint.status)) {
      return next(new AppError('Proof cannot be uploaded in the current complaint status', 400));
    }

    const files = req.files || {};
    const uploadedProofs = [];

    if (Array.isArray(files.beforeImages)) {
      for (const file of files.beforeImages) {
        const url = await uploadImageBuffer(file, 'cleancity/completions');
        uploadedProofs.push({ url, label: 'before' });
      }
    }
    if (Array.isArray(files.afterImages)) {
      for (const file of files.afterImages) {
        const url = await uploadImageBuffer(file, 'cleancity/completions');
        uploadedProofs.push({ url, label: 'after' });
      }
    }
    if (Array.isArray(files.proofImages)) {
      for (const file of files.proofImages) {
        const url = await uploadImageBuffer(file, 'cleancity/completions');
        uploadedProofs.push({ url, label: 'proof' });
      }
    }

    if (uploadedProofs.length === 0) {
      return next(new AppError('Please attach at least one completion proof photograph', 400));
    }

    complaint.completionImages.push(...uploadedProofs);
    if (typeof req.body.completionNotes === 'string' && req.body.completionNotes.trim()) {
      complaint.completionNotes = req.body.completionNotes.trim();
    }
    await complaint.save();

    await ActivityLog.create({
      complaintId: complaint._id,
      changedBy: req.user._id,
      previousStatus: complaint.status,
      newStatus: complaint.status,
      note: `Uploaded ${uploadedProofs.length} completion proof photograph(s).`,
    });

    return res.json({
      success: true,
      message: 'Completion proof uploaded successfully',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getWorkerDashboard,
  getAssignedTasks,
  uploadCompletionProof,
};
