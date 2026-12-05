const { sendSuccess } = require('../utils/apiResponse');
const enquiryService = require('../services/enquiry.service');
const { requireCustomerByUserId } = require('../services/customer.service');
const {
  parsePositiveInt,
  validateCreateEnquiry,
  validateEnquiryListQuery,
  validateRespondEnquiry,
} = require('../validators/enquiry.validator');

async function createEnquiry(req, res, next) {
  try {
    const payload = validateCreateEnquiry(req.body, req.user);
    const customerId = req.user?.customer?.id ?? null;
    const enquiry = await enquiryService.createEnquiry(payload, customerId);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Enquiry submitted successfully. Our team will respond shortly.',
      data: { enquiry },
    });
  } catch (error) {
    return next(error);
  }
}

async function listMyEnquiries(req, res, next) {
  try {
    const customer = await requireCustomerByUserId(req.user.id);
    const enquiries = await enquiryService.listMyEnquiries(customer.id);
    return sendSuccess(res, {
      message: 'Your enquiries retrieved.',
      data: { enquiries },
    });
  } catch (error) {
    return next(error);
  }
}

async function listAllEnquiries(req, res, next) {
  try {
    const filters = validateEnquiryListQuery(req.query);
    const enquiries = await enquiryService.listAllEnquiries(filters);
    return sendSuccess(res, {
      message: 'Enquiries retrieved successfully.',
      data: { enquiries },
    });
  } catch (error) {
    return next(error);
  }
}

async function respondToEnquiry(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Enquiry id');
    const payload = validateRespondEnquiry(req.body);
    const enquiry = await enquiryService.respondToEnquiry(id, req.user.id, payload);
    return sendSuccess(res, {
      message: 'Enquiry updated successfully.',
      data: { enquiry },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createEnquiry,
  listMyEnquiries,
  listAllEnquiries,
  respondToEnquiry,
};
