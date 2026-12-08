const express = require('express');
const { body } = require('express-validator');
const messageController = require('../controllers/messageController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const { validateRequest } = require('../middleware/validate');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate, requireRole(ROLES.CITIZEN, ROLES.WORKER));

router.get('/conversations', messageController.getConversations);
router.get('/:complaintId', messageController.getComplaintMessages);

router.post(
  '/:complaintId',
  [
    body('message')
      .trim()
      .isLength({ min: 1, max: 2000 })
      .withMessage('Message must be between 1 and 2000 characters'),
  ],
  validateRequest,
  messageController.sendComplaintMessage
);

module.exports = router;
