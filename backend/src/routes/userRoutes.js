const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/profile', userController.getProfile);

router.patch(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2 to 100 characters'),
    body('phone').optional().trim().isLength({ min: 7, max: 20 }).withMessage('Phone number must be valid'),
  ],
  validateRequest,
  userController.updateProfile
);

router.patch(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
    body('confirmNewPassword').notEmpty().withMessage('Please confirm your new password'),
  ],
  validateRequest,
  userController.changePassword
);

module.exports = router;
