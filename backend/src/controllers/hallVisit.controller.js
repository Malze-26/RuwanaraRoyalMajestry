const { sendSuccess } = require('../utils/apiResponse');
const hallVisitService = require('../services/hallVisit.service');
const { parsePositiveInt } = require('../validators/hall.validator');
const {
  validateSlotsQuery,
  validateCreateVisit,
  validateReschedule,
  validateStaffNote,
  validateOutcome,
  validateStaffVisitQuery,
} = require('../validators/hallVisit.validator');

const visitId = (req) => parsePositiveInt(req.params.id, 'visitId');

function handle(fn) {
  return async (req, res, next) => {
    try {
      return await fn(req, res);
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = {
  getSlots: handle(async (req, res) => {
    const data = await hallVisitService.getVisitSlots(validateSlotsQuery(req.query));
    return sendSuccess(res, { message: 'Hall visit slots retrieved.', data });
  }),
  createVisit: handle(async (req, res) => {
    const visit = await hallVisitService.createVisit(req.user, validateCreateVisit(req.body));
    return sendSuccess(res, { statusCode: 201, message: 'Hall visit requested.', data: { visit } });
  }),
  getMyVisits: handle(async (req, res) => {
    const visits = await hallVisitService.listMyVisits(req.user);
    return sendSuccess(res, { message: 'Your hall visits retrieved.', data: { visits } });
  }),
  cancelMyVisit: handle(async (req, res) => {
    const visit = await hallVisitService.cancelMyVisit(req.user, visitId(req));
    return sendSuccess(res, { message: 'Hall visit cancelled.', data: { visit } });
  }),
  getAllVisits: handle(async (req, res) => {
    const visits = await hallVisitService.listAllVisits(validateStaffVisitQuery(req.query));
    return sendSuccess(res, { message: 'Hall visits retrieved.', data: { visits } });
  }),
  confirmVisit: handle(async (req, res) => {
    const visit = await hallVisitService.confirmVisit(req.user, visitId(req), validateStaffNote(req.body));
    return sendSuccess(res, { message: 'Hall visit confirmed.', data: { visit } });
  }),
  rescheduleVisit: handle(async (req, res) => {
    const visit = await hallVisitService.rescheduleVisit(req.user, visitId(req), validateReschedule(req.body));
    return sendSuccess(res, { message: 'Hall visit rescheduled.', data: { visit } });
  }),
  cancelVisitByStaff: handle(async (req, res) => {
    const payload = validateStaffNote(req.body, { required: true });
    const visit = await hallVisitService.cancelVisitByStaff(req.user, visitId(req), payload);
    return sendSuccess(res, { message: 'Hall visit cancelled.', data: { visit } });
  }),
  recordOutcome: handle(async (req, res) => {
    const visit = await hallVisitService.recordVisitOutcome(req.user, visitId(req), validateOutcome(req.body));
    return sendSuccess(res, { message: `Hall visit marked as ${visit.status}.`, data: { visit } });
  }),
};
