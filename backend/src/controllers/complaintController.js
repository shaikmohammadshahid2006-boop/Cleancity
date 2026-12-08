const Complaint = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const { ROLES } = require('../config/constants');
const { canViewComplaint } = require('../middleware/authorize');
const { uploadImageBuffer } = require('../services/storageService');
const { createAndEmitNotification } = require('../services/notificationService');
const AppError = require('../utils/AppError');

async function createComplaint(req, res, next) {
  try {
    const { category, description, latitude, longitude, address } = req.body;

    if (!req.file) {
      return next(new AppError('A photograph of the sanitation issue is required', 400));
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return next(new AppError('Valid latitude and longitude coordinates are required', 400));
    }

    const imageUrl = await uploadImageBuffer(req.file, 'cleancity/complaints');

    const complaint = await Complaint.create({
      citizenId: req.user._id,
      category,
      description,
      complaintImage: imageUrl,
      location: {
        latitude: lat,
        longitude: lng,
        address: typeof address === 'string' ? address.trim() : '',
      },
      status: 'Pending Assignment',
    });

    await ActivityLog.create({
      complaintId: complaint._id,
      changedBy: req.user._id,
      previousStatus: 'Submitted',
      newStatus: 'Pending Assignment',
      note: 'Complaint submitted by citizen and queued for worker assignment.',
    });

    await createAndEmitNotification({
      recipientId: req.user._id,
      complaintId: complaint._id,
      title: 'Complaint Submitted',
      message: `Your complaint ${complaint.complaintCode} (${complaint.category}) has been received and is pending assignment.`,
    });

    const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createAndEmitNotification({
          recipientId: admin._id,
          complaintId: complaint._id,
          title: 'New Sanitation Complaint',
          message: `Complaint ${complaint.complaintCode} (${complaint.category}) submitted and awaiting assignment.`,
        })
      )
    );

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

async function listComplaints(req, res, next) {
  try {
    const { status, category } = req.query;
    const filter = {};

    if (req.user.role === ROLES.CITIZEN) {
      filter.citizenId = req.user._id;
    } else if (req.user.role === ROLES.WORKER) {
      filter.assignedWorkerId = req.user._id;
    }

    if (status) filter.status = status;
    if (category) filter.category = category;

    let query = Complaint.find(filter).sort({ createdAt: -1 });

    if (req.user.role === ROLES.CITIZEN) {
      query = query.populate('assignedWorkerId', 'name phone');
    } else if (req.user.role === ROLES.WORKER) {
      query = query.populate('citizenId', 'name phone');
    } else if (req.user.role === ROLES.ADMIN) {
      query = query
        .populate('citizenId', 'name email phone')
        .populate('assignedWorkerId', 'name email phone');
    }

    const complaints = await query.lean();

    return res.json({
      success: true,
      count: complaints.length,
      complaints,
    });
  } catch (error) {
    return next(error);
  }
}

async function getComplaintById(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('citizenId', 'name email phone')
      .populate('assignedWorkerId', 'name email phone');

    if (!complaint) {
      return next(new AppError('Complaint not found', 404));
    }

    if (!canViewComplaint(complaint, req.user)) {
      return next(new AppError('You are not authorized to view this complaint', 403));
    }

    const activityLogs = await ActivityLog.find({ complaintId: complaint._id })
      .populate('changedBy', 'name role')
      .sort({ createdAt: 1 })
      .lean();

    const complaintObj = complaint.toObject();

    // Minimize personal details exposed across roles
    if (req.user.role === ROLES.CITIZEN) {
      complaintObj.citizenId = {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
      };
      if (complaintObj.assignedWorkerId) {
        complaintObj.assignedWorkerId = {
          _id: complaintObj.assignedWorkerId._id,
          name: complaintObj.assignedWorkerId.name,
          phone: complaintObj.assignedWorkerId.phone,
        };
      }
    } else if (req.user.role === ROLES.WORKER) {
      if (complaintObj.citizenId) {
        complaintObj.citizenId = {
          _id: complaintObj.citizenId._id,
          name: complaintObj.citizenId.name,
          phone: complaintObj.citizenId.phone,
        };
      }
    }

    return res.json({
      success: true,
      complaint: complaintObj,
      activityLogs,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateComplaintStatusByWorker(req, res, next) {
  try {
    const { status, note, completionNotes } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return next(new AppError('Complaint not found', 404));
    }

    if (
      !complaint.assignedWorkerId ||
      complaint.assignedWorkerId.toString() !== req.user._id.toString()
    ) {
      return next(new AppError('You can only update complaints assigned to you', 403));
    }

    const validTransitions = {
      Assigned: ['In Progress'],
      'In Progress': ['Completed'],
    };

    const allowedNext = validTransitions[complaint.status] || [];
    if (!allowedNext.includes(status)) {
      return next(
        new AppError(`Cannot transition complaint from "${complaint.status}" to "${status}"`, 400)
      );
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

    if (status === 'Completed') {
      const totalProofs = complaint.completionImages.length + uploadedProofs.length;
      if (totalProofs === 0) {
        return next(
          new AppError('Please upload completion proof photographs before marking the task Completed', 400)
        );
      }
      complaint.completedAt = new Date();
    }

    if (uploadedProofs.length > 0) {
      complaint.completionImages.push(...uploadedProofs);
    }

    if (typeof completionNotes === 'string' && completionNotes.trim()) {
      complaint.completionNotes = completionNotes.trim();
    }

    const previousStatus = complaint.status;
    complaint.status = status;
    await complaint.save();

    await ActivityLog.create({
      complaintId: complaint._id,
      changedBy: req.user._id,
      previousStatus,
      newStatus: status,
      note:
        (typeof note === 'string' && note.trim()) ||
        (status === 'In Progress'
          ? 'Field worker started sanitation work on site.'
          : 'Field worker completed sanitation work and submitted proof.'),
    });

    await createAndEmitNotification({
      recipientId: complaint.citizenId,
      complaintId: complaint._id,
      title: `Complaint ${status}`,
      message: `Your complaint ${complaint.complaintCode} status changed from ${previousStatus} to ${status}.`,
    });

    return res.json({
      success: true,
      message: `Task status updated to ${status}`,
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createComplaint,
  listComplaints,
  getComplaintById,
  updateComplaintStatusByWorker,
};
