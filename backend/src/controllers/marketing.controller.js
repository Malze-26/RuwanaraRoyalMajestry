const email = require('../services/email.service');
const { sendSuccess, AppError } = require('../utils/apiResponse');

exports.audience = async (req, res, next) => {
  try { return sendSuccess(res, { data: { optedInCustomers: await email.countOptedInCustomers() } }); } catch (e) { return next(e); }
};

exports.sendOffer = async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) throw new AppError('Invalid id.', 400);
    return sendSuccess(res, { message: 'Promotional campaign processed', data: await email.sendOfferCampaign(id) });
  } catch (e) { return next(e); }
};
