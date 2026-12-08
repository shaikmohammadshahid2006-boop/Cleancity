const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');

const uploadsDir = path.resolve(__dirname, '../../uploads');

function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinaryCloudName &&
      env.cloudinaryApiKey &&
      env.cloudinaryApiSecret &&
      env.cloudinaryCloudName !== 'your_cloudinary_cloud_name'
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
}

function getExtensionFromMime(mimeType) {
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/webp') return '.webp';
  return '.jpg';
}

async function uploadImageBuffer(file, folder = 'cleancity/complaints') {
  if (!file || !file.buffer) {
    throw new AppError('Image file is required', 400);
  }

  if (isCloudinaryConfigured() && env.storageDriver !== 'local') {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
        },
        (error, result) => {
          if (error) {
            return reject(new AppError('Failed to upload image to cloud storage', 502));
          }
          resolve(result.secure_url);
        }
      );
      stream.end(file.buffer);
    });
  }

  if (env.nodeEnv === 'production' && env.storageDriver !== 'local' && !isCloudinaryConfigured()) {
    throw new AppError(
      'Persistent cloud storage (Cloudinary) must be configured in production.',
      500
    );
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '');
  const targetDir = path.join(uploadsDir, safeFolder);
  fs.mkdirSync(targetDir, { recursive: true });

  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${getExtensionFromMime(
    file.mimetype
  )}`;
  const targetPath = path.join(targetDir, filename);
  await fs.promises.writeFile(targetPath, file.buffer);

  return `/uploads/${safeFolder}/${filename}`;
}

module.exports = {
  uploadImageBuffer,
  isCloudinaryConfigured,
  uploadsDir,
};
