const { rateLimit } = require('express-rate-limit');

function limiter({ windowMinutes, max, message }) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message },
  });
}

// Note: on Vercel each serverless instance keeps its own counters, so these are
// a per-instance brake against brute force, not an exact global limit.
const loginLimiter = limiter({
  windowMinutes: 15,
  max: 10,
  message: 'Too many login attempts. Please wait 15 minutes and try again.',
});

const registerLimiter = limiter({
  windowMinutes: 60,
  max: 10,
  message: 'Too many sign-up attempts from this network. Please try again later.',
});

const passwordResetLimiter = limiter({
  windowMinutes: 15,
  max: 5,
  message: 'Too many password reset requests. Please wait 15 minutes and try again.',
});

module.exports = { loginLimiter, registerLimiter, passwordResetLimiter };
