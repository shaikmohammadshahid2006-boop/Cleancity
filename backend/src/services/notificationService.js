const Notification = require('../models/Notification');

let ioInstance = null;

function setSocketIO(io) {
  ioInstance = io;
}

function getSocketIO() {
  return ioInstance;
}

async function createAndEmitNotification({ recipientId, complaintId = null, title, message }) {
  const notification = await Notification.create({
    recipientId,
    complaintId,
    title,
    message,
  });

  if (ioInstance) {
    ioInstance.to(`user:${recipientId.toString()}`).emit('notification:new', {
      id: notification._id.toString(),
      recipientId: notification.recipientId.toString(),
      complaintId: notification.complaintId ? notification.complaintId.toString() : null,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    });
  }

  return notification;
}

module.exports = {
  setSocketIO,
  getSocketIO,
  createAndEmitNotification,
};
