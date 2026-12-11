const { sendSuccess } = require('../utils/apiResponse');
const feedbackService = require('../services/feedback.service');
const { requireCustomerByUserId } = require('../services/customer.service');
const {
  parsePositiveInt,
  validateCreateFeedback,
  validatePublicFeedbackQuery,
  validateFeedbackListQuery,
  validateModerateFeedback,
} = require('../validators/feedback.validator');

async function createFeedback(req, res, next) {
  try {
    const customer = await requireCustomerByUserId(req.user.id);
    const payload = validateCreateFeedback(req.body);
    const feedback = await feedbackService.createFeedback(customer.id, payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Thank you for your feedback!',
      data: { feedback },
    });
  } catch (error) {
    return next(error);
  }
}

async function listMyFeedback(req, res, next) {
  try {
    const customer = await requireCustomerByUserId(req.user.id);
    const feedbacks = await feedbackService.listMyFeedback(customer.id);
    return sendSuccess(res, {
      message: 'Your feedback retrieved.',
      data: { feedbacks },
    });
  } catch (error) {
    return next(error);
  }
}

async function listPublicFeedback(req, res, next) {
  try {
    const filters = validatePublicFeedbackQuery(req.query);
    const feedbacks = await feedbackService.listPublicFeedback(filters);
    return sendSuccess(res, {
      message: 'Published feedback retrieved.',
      data: { feedbacks },
    });
  } catch (error) {
    return next(error);
  }
}

async function listAllFeedback(req, res, next) {
  try {
    const filters = validateFeedbackListQuery(req.query);
    const feedbacks = await feedbackService.listAllFeedback(filters);
    return sendSuccess(res, {
      message: 'Feedback records retrieved.',
      data: { feedbacks },
    });
  } catch (error) {
    return next(error);
  }
}

async function moderateFeedback(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Feedback id');
    const payload = validateModerateFeedback(req.body);
    const feedback = await feedbackService.moderateFeedback(id, payload);
    return sendSuccess(res, {
      message: 'Feedback visibility updated.',
      data: { feedback },
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteFeedback(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Feedback id');
    const result = await feedbackService.deleteFeedback(id);
    return sendSuccess(res, {
      message: 'Feedback removed.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createFeedback,
  listMyFeedback,
  listPublicFeedback,
  listAllFeedback,
  moderateFeedback,
  deleteFeedback,
};
