const express = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const {
  loginLimiter,
  registerLimiter,
  passwordResetLimiter,
} = require('../middlewares/rateLimit.middleware');

const router = express.Router();

router.post('/register', registerLimiter, authController.register);
router.post('/login', loginLimiter, authController.login);
router.post('/logout', authController.logout);
router.post('/forgot-password', passwordResetLimiter, authController.forgotPassword);
router.post('/reset-password', passwordResetLimiter, authController.resetPassword);
router.post('/change-password', authenticate, loginLimiter, authController.changePassword);
router.get('/me', authenticate, authController.me);

module.exports = router;
