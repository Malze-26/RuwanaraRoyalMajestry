const { sendSuccess } = require('../utils/apiResponse');
const authService = require('../services/auth.service');
const { validateLogin } = require('../validators/auth.validator');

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
  login,
  me,
};
