const { AppError } = require('../utils/apiResponse');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLogin(body = {}) {
  if (typeof body.email !== 'string' || !body.email.trim()) {
    throw new AppError('Email is required.', 400);
  }
  const email = body.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  if (typeof body.password !== 'string' || !body.password) {
    throw new AppError('Password is required.', 400);
  }

  return {
    email,
    password: body.password,
  };
}

module.exports = {
  validateLogin,
};
