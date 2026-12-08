const Complaint = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const { canViewComplaint } = require('../middleware/authorize');
const AppError = require('../utils/AppError');

async function getComplaintActivity(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.complaintId);
    if (!complaint) {
      return next(new AppError('Complaint not found', 404));
    }

    if (!canViewComplaint(complaint, req.user)) {
      return next(new AppError('You are not authorized to view activity logs for this complaint', 403));
    }

    const logs = await ActivityLog.find({ complaintId: complaint._id })
      .populate('changedBy', 'name role')
      .sort({ createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      logs,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getComplaintActivity };
