const crypto = require('crypto');
const express = require('express');
const env = require('../config/env');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { authenticate, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();

// Sub-folders admins may upload into, and the permission each one needs.
const FOLDER_PERMISSIONS = {
  rooms: 'manageRooms',
  halls: 'manageHalls',
  packages: 'manageHalls',
  restaurants: 'manageMenus',
  'menu-items': 'manageMenus',
  facilities: 'manageFacilities',
};

function hasPermission(user, key) {
  const permissions = user.role.permissions || {};
  if (user.role.name === 'ADMIN' || permissions.all === true) return true;
  if (permissions[key] === true) return true;
  // Facilities are managed from the Dining & Facilities page (manageMenus)
  return key === 'manageFacilities' && permissions.manageMenus === true;
}

/**
 * POST /api/v1/uploads/signature  { folder: 'rooms' | 'halls' | ... }
 * Returns a short-lived Cloudinary signature so the browser can upload a photo
 * directly to Cloudinary (avoids the serverless request-size limit). The API secret never leaves the server.
 */
router.post(
  '/signature',
  authenticate,
  requireStaffMember,
  requirePermission('manageRooms', 'manageHalls', 'manageMenus', 'manageFacilities'),
  (req, res, next) => {
    try {
      const { cloudName, apiKey, apiSecret, rootFolder } = env.cloudinary;
      if (!cloudName || !apiKey || !apiSecret) {
        throw new AppError(
          'Photo uploads are not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to the backend environment.',
          503
        );
      }

      const folderKey = String(req.body?.folder || '');
      const permission = FOLDER_PERMISSIONS[folderKey];
      if (!permission) {
        throw new AppError(`folder must be one of: ${Object.keys(FOLDER_PERMISSIONS).join(', ')}.`, 400);
      }
      if (!hasPermission(req.user, permission)) {
        throw new AppError(`Missing required permission: ${permission}`, 403);
      }

      const timestamp = Math.round(Date.now() / 1000);
      const folder = `${rootFolder}/${folderKey}`;
      // Cloudinary signature: SHA-1 of the alphabetically sorted params + API secret
      const toSign = `folder=${folder}&timestamp=${timestamp}`;
      const signature = crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');

      return sendSuccess(res, {
        message: 'Upload signature created',
        data: { cloudName, apiKey, folder, timestamp, signature },
      });
    } catch (error) {
      return next(error);
    }
  }
);

module.exports = router;
