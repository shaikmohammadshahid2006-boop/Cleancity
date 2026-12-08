const Complaint = require('../models/Complaint');
const Message = require('../models/Message');
const { ROLES } = require('../config/constants');
const { canAccessComplaintChat } = require('../middleware/authorize');
const { getSocketIO, createAndEmitNotification } = require('../services/notificationService');
const AppError = require('../utils/AppError');

async function getConversations(req, res, next) {
  try {
    if (req.user.role === ROLES.ADMIN) {
      return next(new AppError('Administrators cannot access private citizen-worker conversations', 403));
    }

    const filter =
      req.user.role === ROLES.CITIZEN
        ? { citizenId: req.user._id, assignedWorkerId: { $ne: null } }
        : { assignedWorkerId: req.user._id };

    const complaints = await Complaint.find(filter)
      .populate('citizenId', 'name phone')
      .populate('assignedWorkerId', 'name phone')
      .sort({ updatedAt: -1 })
      .lean();

    const complaintIds = complaints.map((c) => c._id);

    const [lastMessages, unreadCounts] = await Promise.all([
      Message.aggregate([
        { $match: { complaintId: { $in: complaintIds } } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: '$complaintId',
            lastMessage: { $first: '$$ROOT' },
          },
        },
      ]),
      Message.aggregate([
        {
          $match: {
            complaintId: { $in: complaintIds },
            senderId: { $ne: req.user._id },
            readAt: null,
          },
        },
        {
          $group: {
            _id: '$complaintId',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const lastMap = new Map(lastMessages.map((item) => [item._id.toString(), item.lastMessage]));
    const unreadMap = new Map(unreadCounts.map((item) => [item._id.toString(), item.count]));

    const conversations = complaints.map((complaint) => {
      const idStr = complaint._id.toString();
      const participant =
        req.user.role === ROLES.CITIZEN ? complaint.assignedWorkerId : complaint.citizenId;
      return {
        complaintId: idStr,
        complaintCode: complaint.complaintCode,
        category: complaint.category,
        status: complaint.status,
        participant: participant
          ? {
              id: participant._id.toString(),
              name: participant.name,
              phone: participant.phone,
              role: req.user.role === ROLES.CITIZEN ? ROLES.WORKER : ROLES.CITIZEN,
            }
          : null,
        lastMessage: lastMap.get(idStr) || null,
        unreadCount: unreadMap.get(idStr) || 0,
      };
    });

    return res.json({
      success: true,
      conversations,
    });
  } catch (error) {
    return next(error);
  }
}

async function getComplaintMessages(req, res, next) {
  try {
    if (req.user.role === ROLES.ADMIN) {
      return next(new AppError('Administrators are prohibited from reading private messages', 403));
    }

    const complaint = await Complaint.findById(req.params.complaintId)
      .populate('citizenId', 'name phone')
      .populate('assignedWorkerId', 'name phone');

    if (!complaint) {
      return next(new AppError('Complaint not found', 404));
    }

    if (!canAccessComplaintChat(complaint, req.user)) {
      return next(
        new AppError(
          'You are not authorized to access messages for this complaint (or no worker is assigned yet)',
          403
        )
      );
    }

    const now = new Date();
    const markResult = await Message.updateMany(
      {
        complaintId: complaint._id,
        senderId: { $ne: req.user._id },
        readAt: null,
      },
      { $set: { readAt: now } }
    );

    const io = getSocketIO();
    if (io && markResult.modifiedCount > 0) {
      io.to(`complaint:${complaint._id.toString()}`).emit('message:read', {
        complaintId: complaint._id.toString(),
        readerId: req.user._id.toString(),
        readAt: now,
      });
    }

    const messages = await Message.find({ complaintId: complaint._id })
      .sort({ createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      complaint: {
        id: complaint._id.toString(),
        complaintCode: complaint.complaintCode,
        category: complaint.category,
        status: complaint.status,
        citizen: complaint.citizenId
          ? { id: complaint.citizenId._id.toString(), name: complaint.citizenId.name }
          : null,
        worker: complaint.assignedWorkerId
          ? { id: complaint.assignedWorkerId._id.toString(), name: complaint.assignedWorkerId.name }
          : null,
      },
      messages,
    });
  } catch (error) {
    return next(error);
  }
}

async function sendComplaintMessage(req, res, next) {
  try {
    if (req.user.role === ROLES.ADMIN) {
      return next(new AppError('Administrators cannot participate in private chats', 403));
    }

    const complaint = await Complaint.findById(req.params.complaintId);
    if (!complaint) {
      return next(new AppError('Complaint not found', 404));
    }

    if (!canAccessComplaintChat(complaint, req.user)) {
      return next(new AppError('You are not authorized to send messages in this conversation', 403));
    }

    const text = String(req.body.message || '').trim();
    if (!text) {
      return next(new AppError('Message text cannot be empty', 400));
    }

    const savedMessage = await Message.create({
      complaintId: complaint._id,
      senderId: req.user._id,
      senderRole: req.user.role,
      message: text,
    });

    const payload = {
      _id: savedMessage._id.toString(),
      complaintId: savedMessage.complaintId.toString(),
      senderId: savedMessage.senderId.toString(),
      senderRole: savedMessage.senderRole,
      senderName: req.user.name,
      message: savedMessage.message,
      readAt: savedMessage.readAt,
      createdAt: savedMessage.createdAt,
    };

    const io = getSocketIO();
    if (io) {
      io.to(`complaint:${complaint._id.toString()}`).emit('message:new', payload);
    }

    const recipientId =
      req.user.role === ROLES.CITIZEN ? complaint.assignedWorkerId : complaint.citizenId;

    if (recipientId) {
      await createAndEmitNotification({
        recipientId,
        complaintId: complaint._id,
        title: `New Message on ${complaint.complaintCode}`,
        message: `${req.user.name}: ${text.slice(0, 80)}${text.length > 80 ? '...' : ''}`,
      });
    }

    return res.status(201).json({
      success: true,
      message: payload,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getConversations,
  getComplaintMessages,
  sendComplaintMessage,
};
