const { AppError } = require('../utils/apiResponse');

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseUtcDateOnly(raw, label) {
  if (typeof raw !== 'string' || !ISO_DATE_RE.test(raw.trim())) {
    throw new AppError(`${label} must be in YYYY-MM-DD format.`, 400);
  }
  const clean = raw.trim();
  const parsed = new Date(`${clean}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== clean) {
    throw new AppError(`${label} is not a valid calendar date.`, 400);
  }
  return parsed;
}

function validateReportQuery(query = {}) {
  const result = {};

  if (query.from !== undefined && query.from !== '') {
    result.from = parseUtcDateOnly(String(query.from), 'from');
  }
  if (query.to !== undefined && query.to !== '') {
    result.to = parseUtcDateOnly(String(query.to), 'to');
  }

  if (result.from && result.to && result.from.getTime() > result.to.getTime()) {
    throw new AppError('"from" date must be on or before "to" date.', 400);
  }

  return result;
}

module.exports = {
  validateReportQuery,
};
