const nodemailer = require('nodemailer');
const env = require('./env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });

  return transporter;
}

/**
 * Send an email via Nodemailer. Gracefully skips when SMTP is not configured in dev.
 */
async function sendEmail({ to, subject, text, html }) {
  const client = getTransporter();
  if (!client) {
    if (env.nodeEnv === 'development') {
      console.info(`[Mailer skipped - SMTP not configured] To: ${to} | Subject: ${subject}`);
    }
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  await client.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  return { sent: true };
}

module.exports = {
  sendEmail,
};
