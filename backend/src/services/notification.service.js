const prisma = require('../config/db');
const { sendEmail } = require('../config/mailer');
const { NOTIFICATION_TYPES } = require('../constants');

/**
 * Shared Notification Contract (Owner: Member 8; consumed by Members 2, 4, 5).
 * Creates an in-app notification record and optionally dispatches an email.
 *
 * @param {object} params
 * @param {number} params.userId - Recipient User ID
 * @param {string} params.title - Short notification heading
 * @param {string} params.message - Detailed notification body
 * @param {string} [params.type] - One of NOTIFICATION_TYPES
 * @param {number} [params.referenceId] - Related booking/reservation/payment ID
 * @param {string} [params.referenceType] - e.g. 'RoomBooking', 'HallReservation', 'Payment'
 * @param {boolean} [params.sendEmailNotification=false] - Whether to send email as well
 * @param {string} [params.emailSubject] - Optional custom email subject
 * @param {string} [params.emailHtml] - Optional HTML email body
 */
async function notifyUser({
  userId,
  title,
  message,
  type = NOTIFICATION_TYPES.SYSTEM,
  referenceId = null,
  referenceType = null,
  sendEmailNotification = false,
  emailSubject = null,
  emailHtml = null,
}) {
  const notification = await prisma.notification.create({
    data: {
      userId,
      title,
      message,
      type,
      referenceId,
      referenceType,
    },
  });

  if (sendEmailNotification) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });

      if (user?.email) {
        const result = await sendEmail({
          to: user.email,
          subject: emailSubject || title,
          text: message,
          html: emailHtml || `<p>${message}</p>`,
        });

        if (result.sent) {
          await prisma.notification.update({
            where: { id: notification.id },
            data: { emailSent: true, emailSentAt: new Date() },
          });
        }
      }
    } catch (emailError) {
      // Do not fail a booking or payment operation if email transport fails
      console.error('[Notification Email Error]', emailError.message);
    }
  }

  return notification;
}

module.exports = {
  notifyUser,
};
