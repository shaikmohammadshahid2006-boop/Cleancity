const { Server } = require('socket.io');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Message = require('../models/Message');
const { ROLES } = require('../config/constants');
const { env } = require('../config/env');
const { verifyAccessToken } = require('../utils/jwt');
const { canAccessComplaintChat } = require('../middleware/authorize');
const { setSocketIO, createAndEmitNotification } = require('../services/notificationService');

function extractSocketToken(socket) {
  if (socket.handshake.auth && socket.handshake.auth.token) {
    return String(socket.handshake.auth.token).replace(/^Bearer\s+/i, '').trim();
  }
  const authHeader = socket.handshake.headers?.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = socket.handshake.headers?.cookie;
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const [key, ...rest] = part.trim().split('=');
      if (key === 'cleancity_token') {
        return decodeURIComponent(rest.join('='));
      }
    }
  }
  return null;
}

function initializeSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrls,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (!user || !user.isActive) {
        return next(new Error('Invalid or inactive user'));
      }

      socket.user = user;
      return next();
    } catch (error) {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    socket.on('conversation:join', async ({ complaintId } = {}, callback) => {
      try {
        if (socket.user.role === ROLES.ADMIN) {
          const err = { success: false, message: 'Administrators cannot join private chat rooms' };
          if (typeof callback === 'function') callback(err);
          return;
        }

        if (!complaintId) {
          const err = { success: false, message: 'complaintId is required' };
          if (typeof callback === 'function') callback(err);
          return;
        }

        const complaint = await Complaint.findById(complaintId);
        if (!complaint || !canAccessComplaintChat(complaint, socket.user)) {
          const err = { success: false, message: 'Unauthorized to join this complaint conversation' };
          if (typeof callback === 'function') callback(err);
          return;
        }

        const roomName = `complaint:${complaint._id.toString()}`;
        await socket.join(roomName);

        if (typeof callback === 'function') {
          callback({ success: true, complaintId: complaint._id.toString() });
        }
      } catch (error) {
        if (typeof callback === 'function') {
          callback({ success: false, message: 'Failed to join conversation' });
        }
      }
    });

    socket.on('conversation:leave', ({ complaintId } = {}) => {
      if (complaintId) {
        socket.leave(`complaint:${String(complaintId)}`);
      }
    });

    socket.on('message:send', async ({ complaintId, message } = {}, callback) => {
      try {
        if (socket.user.role === ROLES.ADMIN) {
          const err = { success: false, message: 'Administrators cannot send private messages' };
          if (typeof callback === 'function') callback(err);
          return;
        }

        const text = String(message || '').trim();
        if (!complaintId || !text || text.length > 2000) {
          const err = { success: false, message: 'Valid complaintId and message (1-2000 chars) are required' };
          if (typeof callback === 'function') callback(err);
          return;
        }

        const complaint = await Complaint.findById(complaintId);
        if (!complaint || !canAccessComplaintChat(complaint, socket.user)) {
          const err = { success: false, message: 'Unauthorized to message in this complaint' };
          if (typeof callback === 'function') callback(err);
          return;
        }

        const saved = await Message.create({
          complaintId: complaint._id,
          senderId: socket.user._id,
          senderRole: socket.user.role,
          message: text,
        });

        const payload = {
          _id: saved._id.toString(),
          complaintId: saved.complaintId.toString(),
          senderId: saved.senderId.toString(),
          senderRole: saved.senderRole,
          senderName: socket.user.name,
          message: saved.message,
          readAt: saved.readAt,
          createdAt: saved.createdAt,
        };

        io.to(`complaint:${complaint._id.toString()}`).emit('message:new', payload);

        const recipientId =
          socket.user.role === ROLES.CITIZEN ? complaint.assignedWorkerId : complaint.citizenId;
        if (recipientId) {
          await createAndEmitNotification({
            recipientId,
            complaintId: complaint._id,
            title: `New Message on ${complaint.complaintCode}`,
            message: `${socket.user.name}: ${text.slice(0, 80)}${text.length > 80 ? '...' : ''}`,
          });
        }

        if (typeof callback === 'function') {
          callback({ success: true, message: payload });
        }
      } catch (error) {
        if (typeof callback === 'function') {
          callback({ success: false, message: 'Failed to send message' });
        }
      }
    });

    socket.on('message:markRead', async ({ complaintId } = {}, callback) => {
      try {
        if (!complaintId || socket.user.role === ROLES.ADMIN) {
          if (typeof callback === 'function') callback({ success: false });
          return;
        }

        const complaint = await Complaint.findById(complaintId);
        if (!complaint || !canAccessComplaintChat(complaint, socket.user)) {
          if (typeof callback === 'function') callback({ success: false });
          return;
        }

        const now = new Date();
        const result = await Message.updateMany(
          {
            complaintId: complaint._id,
            senderId: { $ne: socket.user._id },
            readAt: null,
          },
          { $set: { readAt: now } }
        );

        if (result.modifiedCount > 0) {
          io.to(`complaint:${complaint._id.toString()}`).emit('message:read', {
            complaintId: complaint._id.toString(),
            readerId: socket.user._id.toString(),
            readAt: now,
          });
        }

        if (typeof callback === 'function') callback({ success: true });
      } catch (error) {
        if (typeof callback === 'function') callback({ success: false });
      }
    });
  });

  setSocketIO(io);
  return io;
}

module.exports = { initializeSocketIO };
