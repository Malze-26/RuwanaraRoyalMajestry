const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const env = require('../config/env');
const { AppError } = require('../utils/apiResponse');

/**
 * Verify JWT Bearer token and attach authenticated user + role to req.user.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication token is required.', 401));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authentication token is required.', 401));
    }

    const decoded = jwt.verify(token, env.jwtSecret);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        role: {
          select: {
            id: true,
            name: true,
            permissions: true,
          },
        },
        customer: { select: { id: true, firstName: true, lastName: true } },
        staff: { select: { id: true, firstName: true, lastName: true, department: true, position: true } },
      },
    });

    if (!user || !user.isActive) {
      return next(new AppError('User account is inactive or no longer exists.', 401));
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid or expired authentication token.', 401));
    }
    return next(error);
  }
}

/**
 * Restrict route access to specific role names (e.g. 'CUSTOMER', 'STAFF', 'ADMIN').
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.role.name)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }

    return next();
  };
}

/**
 * Allow any authenticated non-customer staff role (STAFF, ADMIN, or custom roles created by admin).
 */
function requireStaffMember(req, res, next) {
  if (!req.user || !req.user.role) {
    return next(new AppError('Authentication required.', 401));
  }

  if (req.user.role.name === 'CUSTOMER') {
    return next(new AppError('You do not have permission to perform this action.', 403));
  }

  return next();
}

/**
 * Enforce granular permission flags from Role.permissions JSON (ADMIN bypasses with permissions.all).
 * Accepts one or more permission keys (any matching key grants access).
 */
function requirePermission(...permissionKeys) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new AppError('Authentication required.', 401));
    }

    const permissions = req.user.role.permissions || {};
    if (req.user.role.name === 'ADMIN' || permissions.all === true) {
      return next();
    }

    const hasMatch = permissionKeys.some((key) => {
      if (permissions[key] === true) return true;
      // Preserve backwards compatibility for seeded STAFF role before manageOffers flag existed
      if (key === 'manageOffers' && req.user.role.name === 'STAFF' && permissions.manageOffers === undefined) {
        return true;
      }
      return false;
    });

    if (hasMatch) {
      return next();
    }

    return next(new AppError(`Missing required permission: ${permissionKeys.join(' or ')}`, 403));
  };
}

module.exports = {
  authenticate,
  authorize,
  requireStaffMember,
  requirePermission,
};
