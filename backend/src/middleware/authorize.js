const { ROLES } = require('../config/constants');
const AppError = require('../utils/AppError');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    return next();
  };
}

function canViewComplaint(complaint, user) {
  if (!complaint || !user) return false;
  if (user.role === ROLES.ADMIN) return true;
  if (user.role === ROLES.CITIZEN) {
    const citizenId = complaint.citizenId?._id
      ? complaint.citizenId._id.toString()
      : complaint.citizenId.toString();
    return citizenId === user._id.toString();
  }
  if (user.role === ROLES.WORKER) {
    if (!complaint.assignedWorkerId) return false;
    const workerId = complaint.assignedWorkerId?._id
      ? complaint.assignedWorkerId._id.toString()
      : complaint.assignedWorkerId.toString();
    return workerId === user._id.toString();
  }
  return false;
}

function canAccessComplaintChat(complaint, user) {
  if (!complaint || !user) return false;
  if (user.role === ROLES.ADMIN) {
    return false;
  }
  if (user.role === ROLES.CITIZEN) {
    if (!complaint.assignedWorkerId) return false;
    const citizenId = complaint.citizenId?._id
      ? complaint.citizenId._id.toString()
      : complaint.citizenId.toString();
    return citizenId === user._id.toString();
  }
  if (user.role === ROLES.WORKER) {
    if (!complaint.assignedWorkerId) return false;
    const workerId = complaint.assignedWorkerId?._id
      ? complaint.assignedWorkerId._id.toString()
      : complaint.assignedWorkerId.toString();
    return workerId === user._id.toString();
  }
  return false;
}

module.exports = {
  requireRole,
  canViewComplaint,
  canAccessComplaintChat,
};
