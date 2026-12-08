const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const env = require('../config/env');
const { sendEmail } = require('../config/mailer');
const { ROLES, NOTIFICATION_TYPES } = require('../constants');
const { AppError } = require('../utils/apiResponse');
const { renderEmail } = require('../utils/emailTemplate');
const { hashPassword, comparePassword } = require('../utils/password');
const { notifyUser } = require('./notification.service');

const SAFE_USER_SELECT = {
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
  customer: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      country: true,
      address: true,
      passportOrNic: true,
      marketingOptIn: true,
    },
  },
  staff: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      department: true,
      position: true,
    },
  },
};

function signAuthToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role.name },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...SAFE_USER_SELECT,
      passwordHash: true,
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const passwordMatches = await comparePassword(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact an administrator.', 403);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const token = signAuthToken(user);
  const { passwordHash, ...safeUser } = user;

  return {
    token,
    user: safeUser,
  };
}

async function register(input) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const customerRole = await prisma.role.findUnique({
    where: { name: ROLES.CUSTOMER },
    select: { id: true },
  });
  if (!customerRole) {
    throw new AppError('Customer role is not configured in the system.', 500);
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.$transaction(async (tx) => {
    return tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        roleId: customerRole.id,
        isActive: true,
        lastLoginAt: new Date(),
        customer: {
          create: {
            firstName: input.firstName,
            lastName: input.lastName,
            phone: input.phone,
            country: input.country,
            address: input.address,
            passportOrNic: input.passportOrNic,
            marketingOptIn: input.marketingOptIn,
          },
        },
      },
      select: SAFE_USER_SELECT,
    });
  });

  try {
    await notifyUser({
      userId: user.id,
      title: 'Welcome to Ruwanara Royal Majestry',
      message: `Hello ${input.firstName}, your customer account is ready. You can now book rooms, reserve halls, and manage your profile.`,
      type: NOTIFICATION_TYPES.SYSTEM,
      referenceId: user.customer?.id ?? null,
      referenceType: 'Customer',
      sendEmailNotification: true,
    });
  } catch (err) {
    console.error('[Welcome Notification Error]', err.message);
  }

  const token = signAuthToken(user);

  return {
    token,
    user,
  };
}

async function forgotPassword(email) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      isActive: true,
      customer: { select: { firstName: true } },
      staff: { select: { firstName: true } },
    },
  });

  if (!user || !user.isActive) {
    return { requested: true };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const resetTokenHash = hashResetToken(rawToken);
  const resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetTokenHash,
      resetTokenExpiresAt,
    },
  });

  const resetPath = `/reset-password?token=${rawToken}`;
  const firstName = user.customer?.firstName || user.staff?.firstName || 'Guest';

  if (env.nodeEnv === 'development') {
    console.info(`[Password Reset Link (dev)] ${env.clientUrl}${resetPath}`);
  }

  try {
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request — Ruwanara Royal Majestry',
      text: `Hello ${firstName}, reset your password using this link (valid for 15 minutes): ${env.clientUrl}${resetPath}`,
      html: renderEmail({
        title: 'Password Reset Request',
        bodyHtml: `<p>Hello ${firstName},</p><p>We received a request to reset your password. Click the button below to choose a new password. This link expires in 15 minutes.</p><p>If you did not request a password reset, you can safely ignore this email.</p>`,
        ctaText: 'Reset Password',
        ctaPath: resetPath,
      }),
    });
  } catch (err) {
    console.error('[Password Reset Email Error]', err.message);
  }

  return { requested: true };
}

async function resetPassword({ token, password }) {
  const resetTokenHash = hashResetToken(token);

  const user = await prisma.user.findFirst({
    where: {
      resetTokenHash,
      resetTokenExpiresAt: { gt: new Date() },
      isActive: true,
    },
    select: { id: true },
  });

  if (!user) {
    throw new AppError('Invalid or expired password reset token.', 400);
  }

  const passwordHash = await hashPassword(password);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    },
  });
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true, isActive: true },
  });

  if (!user || !user.isActive) {
    throw new AppError('User account not found.', 404);
  }

  const matches = await comparePassword(currentPassword, user.passwordHash);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });
}

module.exports = {
  login,
  register,
  forgotPassword,
  resetPassword,
  changePassword,
};
