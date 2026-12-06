const { AppError } = require('../utils/apiResponse');
const {
  parsePositiveInt,
  parseRequiredText,
  parseOptionalText,
  parseOptionalBoolean,
  parseQueryBoolean,
} = require('./m2Common.validator');

function validateUpdateCustomerProfile(body = {}) {
  const payload = {};

  if (body.firstName !== undefined) {
    payload.firstName = parseRequiredText(body.firstName, 'First name', { min: 1, max: 80 });
  }
  if (body.lastName !== undefined) {
    payload.lastName = parseRequiredText(body.lastName, 'Last name', { min: 1, max: 80 });
  }
  if (body.phone !== undefined) {
    payload.phone = parseRequiredText(body.phone, 'Phone number', { min: 5, max: 30 });
  }
  if (body.country !== undefined) {
    payload.country = parseOptionalText(body.country, 'Country', { max: 80 });
  }
  if (body.address !== undefined) {
    payload.address = parseOptionalText(body.address, 'Address', { max: 255 });
  }
  if (body.passportOrNic !== undefined) {
    payload.passportOrNic = parseOptionalText(body.passportOrNic, 'Passport or NIC', { max: 50 });
  }
  if (body.marketingOptIn !== undefined) {
    payload.marketingOptIn = parseOptionalBoolean(body.marketingOptIn, 'marketingOptIn');
  }

  if (Object.keys(payload).length === 0) {
    throw new AppError('At least one profile field must be provided.', 400);
  }

  return payload;
}

function validateCustomerListQuery(query = {}) {
  const filters = {};
  if (typeof query.search === 'string' && query.search.trim()) {
    filters.search = query.search.trim();
  }
  const marketingOptIn = parseQueryBoolean(query.marketingOptIn, 'marketingOptIn');
  if (marketingOptIn !== undefined) {
    filters.marketingOptIn = marketingOptIn;
  }
  return filters;
}

module.exports = {
  parsePositiveInt,
  validateUpdateCustomerProfile,
  validateCustomerListQuery,
};
