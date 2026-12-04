const prisma = require('../config/db');
const { sendEmail } = require('../config/mailer');
const { NOTIFICATION_TYPES } = require('../constants');
const { renderEmail, messageBody } = require('../utils/emailTemplate');
const { AppError } = require('../utils/apiResponse');

// Where the in-app / email "View" button leads, per notification type
const LINKS = {
  BOOKING_REQUEST: '/customer/room-bookings',
  BOOKING_CONFIRMED: '/customer/room-bookings',
  BOOKING_REJECTED: '/customer/room-bookings',
  BOOKING_CANCELLED: '/customer/room-bookings',
  BOOKING_UPDATED: '/customer/room-bookings',
  HALL_RESERVATION: '/customer/hall-reservations',
  PAYMENT: '/customer/payments',
  PROMOTION: '/offers',
  ENQUIRY: '/customer/feedback',
  SYSTEM: '/customer/notifications',
};

/**
 * Shared Notification Contract (Owner: Member 8; consumed by Members 2, 4, 5).
 * Creates the in-app notification and optionally sends an email.
 * NEVER throws because of email problems, so booking/payment flows keep working.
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
    data: { userId, title, message, type, referenceId, referenceType },
  });

  if (sendEmailNotification) {
    try {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
      if (user?.email) {
        const result = await sendEmail({
          to: user.email,
          subject: emailSubject || title,
          text: message,
          html: emailHtml || renderEmail({ title, bodyHtml: messageBody(message), ctaText: 'View in your account', ctaPath: LINKS[type] || LINKS.SYSTEM }),
        });
        if (result.sent) {
          await prisma.notification.update({ where: { id: notification.id }, data: { emailSent: true, emailSentAt: new Date() } });
        }
      }
    } catch (emailError) {
      console.error('[Notification Email Error]', emailError.message);
    }
  }
  return notification;
}

/* ---------------- customer-facing queries (always scoped to the owner) ---------------- */

async function listMyNotifications(userId, { page = 1, limit = 20, unreadOnly = false } = {}) {
  const where = { userId, ...(unreadOnly ? { isRead: false } : {}) };
  const [items, total, unread] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);
  return { items, total, unread, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

const unreadCount = (userId) => prisma.notification.count({ where: { userId, isRead: false } });

async function markRead(userId, id) {
  const r = await prisma.notification.updateMany({ where: { id, userId }, data: { isRead: true } });
  if (!r.count) throw new AppError('Notification not found.', 404);
}

async function markAllRead(userId) {
  const r = await prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
  return r.count;
}

async function removeNotification(userId, id) {
  const r = await prisma.notification.deleteMany({ where: { id, userId } });
  if (!r.count) throw new AppError('Notification not found.', 404);
}

module.exports = { notifyUser, listMyNotifications, unreadCount, markRead, markAllRead, removeNotification };
