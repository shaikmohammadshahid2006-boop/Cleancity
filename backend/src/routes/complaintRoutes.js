const express = require('express');
const { body } = require('express-validator');
const complaintController = require('../controllers/complaintController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const { upload } = require('../middleware/upload');
const { validateRequest } = require('../middleware/validate');
const { ROLES, COMPLAINT_CATEGORIES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  requireRole(ROLES.CITIZEN),
  upload.single('complaintImage'),
  [
    body('category').isIn(COMPLAINT_CATEGORIES).withMessage('Please select a valid complaint category'),
    body('description')
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Description must be between 10 and 2000 characters'),
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
    body('address').optional().trim().isLength({ max: 500 }),
  ],
  validateRequest,
  complaintController.createComplaint
);

router.get('/', complaintController.listComplaints);
router.get('/:id', complaintController.getComplaintById);

router.patch(
  '/:id/status',
  requireRole(ROLES.WORKER),
  upload.fields([
    { name: 'beforeImages', maxCount: 2 },
    { name: 'afterImages', maxCount: 2 },
    { name: 'proofImages', maxCount: 4 },
  ]),
  [
    body('status').isIn(['In Progress', 'Completed']).withMessage('Workers can only set status to In Progress or Completed'),
    body('note').optional().trim().isLength({ max: 1000 }),
    body('completionNotes').optional().trim().isLength({ max: 2000 }),
  ],
  validateRequest,
  complaintController.updateComplaintStatusByWorker
);

module.exports = router;
