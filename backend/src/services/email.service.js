const prisma = require('../config/db');
const { sendEmail } = require('../config/mailer');
const { NOTIFICATION_TYPES } = require('../constants');
const { AppError } = require('../utils/apiResponse');
const { renderOfferEmail } = require('../utils/emailTemplate');
const { liveOfferWhere } = require('../validators/offer.validator');

const optedInWhere = { isActive: true, customer: { is: { marketingOptIn: true } } };

const countOptedInCustomers = () => prisma.user.count({ where: optedInWhere });

/**
 * Send a LIVE offer by email + in-app PROMOTION notification
 * to customers with marketingOptIn = true ONLY.
 */
async function sendOfferCampaign(offerId) {
  const offer = await prisma.offer.findFirst({ where: { id: offerId, ...liveOfferWhere() } });
  if (!offer) throw new AppError('Only live offers (active and inside their date range) can be emailed.', 400);

  const users = await prisma.user.findMany({
    where: optedInWhere,
    select: { id: true, email: true, customer: { select: { firstName: true } } },
  });

  let emailed = 0;
  let failed = 0;
  for (const u of users) {
    try {
      const r = await sendEmail({
        to: u.email,
        subject: `Special offer: ${offer.title}`,
        text: `${offer.title} - ${offer.description}`,
        html: renderOfferEmail(offer, u.customer?.firstName),
      });
      if (r.sent) emailed += 1;
    } catch (err) {
      failed += 1;
      console.error('[Promo Email Error]', u.email, err.message);
    }
  }

  if (users.length) {
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        title: offer.title,
        message: offer.description.slice(0, 240),
        type: NOTIFICATION_TYPES.PROMOTION,
        referenceId: offer.id,
        referenceType: 'Offer',
      })),
    });
  }

  return { recipients: users.length, emailed, failed, smtpConfigured: emailed > 0 || users.length === 0 };
}

module.exports = { sendOfferCampaign, countOptedInCustomers };
