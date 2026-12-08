const { sendSuccess } = require('../utils/apiResponse');
const authService = require('../services/auth.service');
const {
  validateLogin,
  validateRegister,
  validateForgotPassword,
  validateResetPassword,
  validateChangePassword,
} = require('../validators/auth.validator');

async function register(req, res, next) {
  try {
    const payload = validateRegister(req.body);
    const result = await authService.register(payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Customer account registered successfully.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const credentials = validateLogin(req.body);
    const result = await authService.login(credentials);
    return sendSuccess(res, {
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    return sendSuccess(res, {
      message: 'Logged out successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = validateForgotPassword(req.body);
    await authService.forgotPassword(email);
    return sendSuccess(res, {
      message: 'If an account exists with this email, password reset instructions have been sent.',
    });
  } catch (error) {
    return next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const payload = validateResetPassword(req.body);
    await authService.resetPassword(payload);
    return sendSuccess(res, {
      message: 'Password has been reset successfully. You can now sign in.',
    });
  } catch (error) {
    return next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const payload = validateChangePassword(req.body);
    await authService.changePassword(req.user.id, payload);
    return sendSuccess(res, {
      message: 'Password updated successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    return sendSuccess(res, {
      message: 'Authenticated user retrieved.',
      data: { user: req.user },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  me,
};
