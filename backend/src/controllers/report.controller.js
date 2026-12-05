const { sendSuccess } = require('../utils/apiResponse');
const reportService = require('../services/report.service');
const { validateReportQuery } = require('../validators/report.validator');

async function getOverview(req, res, next) {
  try {
    const overview = await reportService.getDashboardOverview();
    return sendSuccess(res, {
      message: 'Dashboard overview retrieved successfully.',
      data: overview,
    });
  } catch (error) {
    return next(error);
  }
}

async function getSummary(req, res, next) {
  try {
    const query = validateReportQuery(req.query);
    const summary = await reportService.getReportsSummary(query);
    return sendSuccess(res, {
      message: 'Business reports summary retrieved successfully.',
      data: summary,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getOverview,
  getSummary,
};
