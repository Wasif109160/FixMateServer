const { ObjectId } = require('mongodb');

class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function parseObjectId(id, label = 'ID') {
  if (!id || !ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return new ObjectId(id);
}

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const VALID_CATEGORIES = [
  'Smartphone',
  'Laptop & PC',
  'AC',
  'Refrigerator',
  'TV',
  'Washing Machine',
  'Electrical',
];

const VALID_SERVICE_MODES = ['Home Visit', 'Shop Drop-off'];

module.exports = {
  AppError,
  asyncHandler,
  parseObjectId,
  escapeRegex,
  VALID_CATEGORIES,
  VALID_SERVICE_MODES,
};
