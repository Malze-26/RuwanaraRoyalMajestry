const { AppError } = require('../utils/apiResponse');
const {
  parseEmail,
  parsePassword,
  parseRequiredText,
  parseOptionalText,
  parseOptionalBoolean,
} = require('./m2Common.validator');

function validateLogin(body = {}) {
  const email = parseEmail(body.email);

  if (typeof body.password !== 'string' || !body.password) {
    throw new AppError('Password is required.', 400);
  }

  return {
    email,
    password: body.password,
  };
}

function validateRegister(body = {}) {
  return {
    firstName: parseRequiredText(body.firstName, 'First name', { min: 1, max: 80 }),
    lastName: parseRequiredText(body.lastName, 'Last name', { min: 1, max: 80 }),
    email: parseEmail(body.email),
    password: parsePassword(body.password, 'Password'),
    phone: parseRequiredText(body.phone, 'Phone number', { min: 5, max: 30 }),
    country: parseOptionalText(body.country, 'Country', { max: 80 }) ?? null,
    address: parseOptionalText(body.address, 'Address', { max: 255 }) ?? null,
    passportOrNic: parseOptionalText(body.passportOrNic, 'Passport or NIC', { max: 50 }) ?? null,
    marketingOptIn: parseOptionalBoolean(body.marketingOptIn, 'marketingOptIn') ?? false,
  };
}

function validateForgotPassword(body = {}) {
  return {
    email: parseEmail(body.email),
  };
}

function validateResetPassword(body = {}) {
  const token = parseRequiredText(body.token, 'Reset token', { min: 10, max: 256 });
  const rawPassword = body.newPassword !== undefined ? body.newPassword : body.password;
  return {
    token,
    password: parsePassword(rawPassword, 'New password'),
  };
}

function validateChangePassword(body = {}) {
  if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
    throw new AppError('Current password is required.', 400);
  }
  const newPassword = parsePassword(body.newPassword, 'New password');
  if (body.currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password.', 400);
  }
  return {
    currentPassword: body.currentPassword,
    newPassword,
  };
}

module.exports = {
  validateLogin,
  validateRegister,
  validateForgotPassword,
  validateResetPassword,
  validateChangePassword,
};
