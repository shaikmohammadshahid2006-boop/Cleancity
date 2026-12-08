const Complaint = require('../models/Complaint');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { ROLES, COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } = require('../config/constants');
const { env } = require('../config/env');
const { escapeRegex } = require('../utils/security');
const { createAndEmitNotification } = require('../services/notificationService');
const AppError = require('../utils/AppError');

function getDelayedCutoffDate() {
  return new Date(Date.now() - env.delayedTaskHours * 60 * 60 * 1000);
}

async function getMonitoringDashboard(req, res, next) {
  try {
    const delayedCutoff = getDelayedCutoffDate();

    const [
      statusCountsRaw,
      categoryCountsRaw,
      delayedWork,
      recentActivity,
      recentComplaints,
      activeWorkerCount,
    ] = await Promise.all([
      Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Complaint.countDocuments({
        status: { $in: ['Submitted', 'Pending Assignment', 'Assigned', 'In Progress'] },
        updatedAt: { $lt: delayedCutoff },
      }),
      ActivityLog.find({})
        .populate('complaintId', 'complaintCode category status')
        .populate('changedBy', 'name role')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
      Complaint.find({})
        .populate('citizenId', 'name phone')
        .populate('assignedWorkerId', 'name phone')
        .sort({ updatedAt: -1 })
        .limit(10)
        .lean(),
      User.countDocuments({ role: ROLES.WORKER, isActive: true }),
    ]);

    const statusMap = new Map(statusCountsRaw.map((item) => [item._id, item.count]));
    const categoryMap = new Map(categoryCountsRaw.map((item) => [item._id, item.count]));

    const statusDistribution = COMPLAINT_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) || 0,
    }));

    const categoryStats = COMPLAINT_CATEGORIES.map((category) => ({
      category,
      count: categoryMap.get(category) || 0,
    }));

    const totalReports = statusDistribution.reduce((sum, item) => sum + item.count, 0);
    const pendingWork =
      (statusMap.get('Submitted') || 0) + (statusMap.get('Pending Assignment') || 0);
    const assignedWork = statusMap.get('Assigned') || 0;
    const workInProgress = statusMap.get('In Progress') || 0;
    const completedWork = (statusMap.get('Completed') || 0) + (statusMap.get('Verified') || 0);
    const verifiedWork = statusMap.get('Verified') || 0;

    return res.json({
      success: true,
      delayedThresholdHours: env.delayedTaskHours,
      stats: {
        totalReports,
        pendingWork,
        assignedWork,
        workInProgress,
        completedWork,
        verifiedWork,
        delayedWork,
        activeWorkers: activeWorkerCount,
      },
      statusDistribution,
      categoryStats,
      recentActivity,
      recentComplaints: recentComplaints.map((c) => ({
        ...c,
        hasCompletionProof: Array.isArray(c.completionImages) && c.completionImages.length > 0,
        isDelayed:
          ['Submitted', 'Pending Assignment', 'Assigned', 'In Progress'].includes(c.status) &&
          new Date(c.updatedAt) < delayedCutoff,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

async function getAdminComplaints(req, res, next) {
  try {
    const { status, category, startDate, endDate, area, delayedOnly, search } = req.query;
    const delayedCutoff = getDelayedCutoffDate();
    const filter = {};

    if (status) filter.status = status;
    if (category) filter.category = category;

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (area && area.trim()) {
      filter['location.address'] = { $regex: escapeRegex(area.trim()), $options: 'i' };
    }

    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      filter.$or = [
        { complaintCode: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
        { 'location.address': { $regex: safeSearch, $options: 'i' } },
      ];
    }

    if (delayedOnly === 'true') {
      filter.status = { $in: ['Submitted', 'Pending Assignment', 'Assigned', 'In Progress'] };
      filter.updatedAt = { $lt: delayedCutoff };
    }

    const complaints = await Complaint.find(filter)
      .populate('citizenId', 'name email phone')
      .populate('assignedWorkerId', 'name email phone')
      .sort({ createdAt: -1 })
      .lean();

    const formatted = complaints.map((c) => ({
      ...c,
      hasCompletionProof: Array.isArray(c.completionImages) && c.completionImages.length > 0,
      isDelayed:
        ['Submitted', 'Pending Assignment', 'Assigned', 'In Progress'].includes(c.status) &&
        new Date(c.updatedAt) < delayedCutoff,
    }));

    return res.json({
      success: true,
      count: formatted.length,
      complaints: formatted,
    });
  } catch (error) {
    return next(error);
  }
}

async function getWorkersActivity(req, res, next) {
  try {
    const delayedCutoff = getDelayedCutoffDate();

    const [workers, taskAgg] = await Promise.all([
      User.find({ role: ROLES.WORKER }).select('name email phone isActive createdAt').lean(),
      Complaint.aggregate([
        { $match: { assignedWorkerId: { $ne: null } } },
        {
          $group: {
            _id: '$assignedWorkerId',
            totalAssigned: { $sum: 1 },
            assignedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Assigned'] }, 1, 0] },
            },
            inProgressCount: {
              $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
            },
            completedCount: {
              $sum: { $cond: [{ $in: ['$status', ['Completed', 'Verified']] }, 1, 0] },
            },
            delayedCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $in: ['$status', ['Assigned', 'In Progress']] },
                      { $lt: ['$updatedAt', delayedCutoff] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            lastActivityAt: { $max: '$updatedAt' },
          },
        },
      ]),
    ]);

    const aggMap = new Map(taskAgg.map((item) => [item._id.toString(), item]));

    const workerActivity = workers.map((worker) => {
      const stats = aggMap.get(worker._id.toString()) || {
        totalAssigned: 0,
        assignedCount: 0,
        inProgressCount: 0,
        completedCount: 0,
        delayedCount: 0,
        lastActivityAt: null,
      };
      return {
        id: worker._id.toString(),
        name: worker.name,
        email: worker.email,
        phone: worker.phone,
        isActive: worker.isActive,
        createdAt: worker.createdAt,
        ...stats,
      };
    });

    return res.json({
      success: true,
      workers: workerActivity,
    });
  } catch (error) {
    return next(error);
  }
}

async function assignWorkerToComplaint(req, res, next) {
  try {
    const { workerId, note } = req.body;

    const [complaint, worker] = await Promise.all([
      Complaint.findById(req.params.id),
      User.findOne({ _id: workerId, role: ROLES.WORKER }),
    ]);

    if (!complaint) {
      return next(new AppError('Complaint not found', 404));
    }
    if (!worker) {
      return next(new AppError('Selected field worker was not found', 404));
    }
    if (!worker.isActive) {
      return next(new AppError('Cannot assign task to a deactivated field worker', 400));
    }
    if (['Completed', 'Verified'].includes(complaint.status)) {
      return next(new AppError('Completed or verified complaints cannot be reassigned', 400));
    }

    const previousStatus = complaint.status;
    complaint.assignedWorkerId = worker._id;
    complaint.assignedAt = new Date();
    complaint.status = 'Assigned';
    await complaint.save();

    await ActivityLog.create({
      complaintId: complaint._id,
      changedBy: req.user._id,
      previousStatus,
      newStatus: 'Assigned',
      note:
        (typeof note === 'string' && note.trim()) ||
        `Task assigned to field worker ${worker.name}.`,
    });

    await Promise.all([
      createAndEmitNotification({
        recipientId: worker._id,
        complaintId: complaint._id,
        title: 'New Sanitation Task Assigned',
        message: `You have been assigned complaint ${complaint.complaintCode} (${complaint.category}).`,
      }),
      createAndEmitNotification({
        recipientId: complaint.citizenId,
        complaintId: complaint._id,
        title: 'Field Worker Assigned',
        message: `Field worker ${worker.name} has been assigned to your complaint ${complaint.complaintCode}.`,
      }),
    ]);

    const populated = await Complaint.findById(complaint._id)
      .populate('citizenId', 'name email phone')
      .populate('assignedWorkerId', 'name email phone')
      .lean();

    return res.json({
      success: true,
      message: `Complaint assigned to ${worker.name}`,
      complaint: populated,
    });
  } catch (error) {
    return next(error);
  }
}

async function verifyCompletedComplaint(req, res, next) {
  try {
    const { note } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return next(new AppError('Complaint not found', 404));
    }

    if (complaint.status !== 'Completed') {
      return next(new AppError('Only Completed complaints can be verified', 400));
    }

    const previousStatus = complaint.status;
    complaint.status = 'Verified';
    complaint.verifiedAt = new Date();
    await complaint.save();

    await ActivityLog.create({
      complaintId: complaint._id,
      changedBy: req.user._id,
      previousStatus,
      newStatus: 'Verified',
      note:
        (typeof note === 'string' && note.trim()) ||
        'Administrator verified completion proof and sanitation outcome.',
    });

    const notifications = [
      createAndEmitNotification({
        recipientId: complaint.citizenId,
        complaintId: complaint._id,
        title: 'Complaint Verified',
        message: `Your complaint ${complaint.complaintCode} has been verified as resolved by the Clean City monitoring team.`,
      }),
    ];

    if (complaint.assignedWorkerId) {
      notifications.push(
        createAndEmitNotification({
          recipientId: complaint.assignedWorkerId,
          complaintId: complaint._id,
          title: 'Task Verified',
          message: `Your completed task ${complaint.complaintCode} has been verified by the administrator.`,
        })
      );
    }

    await Promise.all(notifications);

    return res.json({
      success: true,
      message: 'Complaint marked as Verified',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

async function toggleWorkerActive(req, res, next) {
  try {
    const worker = await User.findOne({ _id: req.params.id, role: ROLES.WORKER });
    if (!worker) {
      return next(new AppError('Field worker not found', 404));
    }

    worker.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !worker.isActive;
    await worker.save();

    return res.json({
      success: true,
      message: `Worker account ${worker.isActive ? 'activated' : 'deactivated'}`,
      worker: worker.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getMonitoringDashboard,
  getAdminComplaints,
  getWorkersActivity,
  assignWorkerToComplaint,
  verifyCompletedComplaint,
  toggleWorkerActive,
};
