const prisma = require('../config/db');
const { sendEmail } = require('../config/mailer');
const { NOTIFICATION_TYPES } = require('../constants');
const { AppError } = require('../utils/apiResponse');
const { renderEmail, messageBody } = require('../utils/emailTemplate');
const { notifyUser } = require('./notification.service');

const ENQUIRY_INCLUDE = {
  customer: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      userId: true,
    },
  },
  handledBy: {
    select: {
      id: true,
      email: true,
      staff: { select: { firstName: true, lastName: true } },
    },
  },
};

async function createEnquiry(input, customerId = null) {
  return prisma.enquiry.create({
    data: {
      customerId,
      name: input.name,
      email: input.email,
      phone: input.phone,
      subject: input.subject,
      message: input.message,
      status: 'NEW',
    },
    include: ENQUIRY_INCLUDE,
  });
}

async function listMyEnquiries(customerId) {
  return prisma.enquiry.findMany({
    where: { customerId },
    include: ENQUIRY_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
}

async function listAllEnquiries({ status, search } = {}) {
  const where = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { subject: { contains: search, mode: 'insensitive' } },
      { message: { contains: search, mode: 'insensitive' } },
    ];
  }

  return prisma.enquiry.findMany({
    where,
    include: ENQUIRY_INCLUDE,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
}

async function respondToEnquiry(id, staffUserId, payload) {
  const existing = await prisma.enquiry.findUnique({
    where: { id },
    include: ENQUIRY_INCLUDE,
  });
  if (!existing) {
    throw new AppError('Enquiry not found.', 404);
  }

  const nextStatus = payload.status ?? (payload.replyMessage ? 'RESOLVED' : existing.status);
  const nextReply = payload.replyMessage !== undefined ? payload.replyMessage : existing.replyMessage;

  const updated = await prisma.enquiry.update({
    where: { id },
    data: {
      status: nextStatus,
      replyMessage: nextReply,
      handledById: staffUserId,
      repliedAt: payload.replyMessage ? new Date() : existing.repliedAt,
    },
    include: ENQUIRY_INCLUDE,
  });

  if (payload.replyMessage) {
    if (updated.customer?.userId) {
      await notifyUser({
        userId: updated.customer.userId,
        title: `Response to your enquiry: ${updated.subject}`,
        message: updated.replyMessage,
        type: NOTIFICATION_TYPES.ENQUIRY,
        referenceId: updated.id,
        referenceType: 'Enquiry',
        sendEmailNotification: true,
      });
    } else if (updated.email) {
      try {
        await sendEmail({
          to: updated.email,
          subject: `Re: ${updated.subject} — Ruwanara Royal Majestry`,
          text: updated.replyMessage,
          html: renderEmail({
            title: `Response to your enquiry`,
            bodyHtml: `<p>Dear ${updated.name},</p><p>Regarding your enquiry <strong>${updated.subject}</strong>:</p>${messageBody(updated.replyMessage)}`,
          }),
        });
      } catch (err) {
        console.error('[Enquiry Email Error]', err.message);
      }
    }
  }

  return updated;
}

module.exports = {
  createEnquiry,
  listMyEnquiries,
  listAllEnquiries,
  respondToEnquiry,
};
