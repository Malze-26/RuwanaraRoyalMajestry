const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const env = require('../config/env');
const { AppError } = require('../utils/apiResponse');
const { comparePassword } = require('../utils/password');

async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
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

  const token = jwt.sign(
    { userId: user.id, role: user.role.name },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  const { passwordHash, ...safeUser } = user;

  return {
    token,
    user: safeUser,
  };
}

module.exports = {
  login,
};
