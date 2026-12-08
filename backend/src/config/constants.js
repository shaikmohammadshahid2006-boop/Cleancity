const ROLES = Object.freeze({
  CITIZEN: 'citizen',
  WORKER: 'worker',
  ADMIN: 'admin',
});

const COMPLAINT_CATEGORIES = Object.freeze([
  'Overflowing garbage bins',
  'Illegal garbage dumping',
  'Wet waste problems',
  'Dry waste problems',
  'Plastic waste',
  'Public toilet cleanliness',
  'Drainage problems',
  'Street cleanliness',
  'Other sanitation problems',
]);

const COMPLAINT_STATUSES = Object.freeze([
  'Submitted',
  'Pending Assignment',
  'Assigned',
  'In Progress',
  'Completed',
  'Verified',
]);

const ALLOWED_IMAGE_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

module.exports = {
  ROLES,
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
};
