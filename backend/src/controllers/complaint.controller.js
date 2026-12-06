const { sendSuccess } = require('../utils/apiResponse');
const complaintService = require('../services/complaint.service');
const { requireCustomerByUserId } = require('../services/customer.service');
const {
  parsePositiveInt,
  validateCreateComplaint,
  validateComplaintListQuery,
  validateUpdateComplaint,
} = require('../validators/complaint.validator');

async function createComplaint(req, res, next) {
  try {
    const customer = await requireCustomerByUserId(req.user.id);
    const payload = validateCreateComplaint(req.body);
    const complaint = await complaintService.createComplaint(customer.id, payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Complaint submitted. Our team will review it promptly.',
      data: { complaint },
    });
  } catch (error) {
    return next(error);
  }
}

async function listMyComplaints(req, res, next) {
  try {
    const customer = await requireCustomerByUserId(req.user.id);
    const complaints = await complaintService.listMyComplaints(customer.id);
    return sendSuccess(res, {
      message: 'Your complaints retrieved.',
      data: { complaints },
    });
  } catch (error) {
    return next(error);
  }
}

async function listAllComplaints(req, res, next) {
  try {
    const filters = validateComplaintListQuery(req.query);
    const complaints = await complaintService.listAllComplaints(filters);
    return sendSuccess(res, {
      message: 'Complaints retrieved successfully.',
      data: { complaints },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateComplaint(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Complaint id');
    const payload = validateUpdateComplaint(req.body);
    const complaint = await complaintService.updateComplaint(id, req.user.id, payload);
    return sendSuccess(res, {
      message: 'Complaint updated successfully.',
      data: { complaint },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createComplaint,
  listMyComplaints,
  listAllComplaints,
  updateComplaint,
};
