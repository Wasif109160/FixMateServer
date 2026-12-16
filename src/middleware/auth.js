const jwt = require('jsonwebtoken');
const { getDb } = require('../config/db');
const { jwtSecret } = require('../config/env');
const { AppError, asyncHandler } = require('../utils/errors');

const verifyToken = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Unauthorized: missing bearer token', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Unauthorized: empty token', 401);
  }

  if (!jwtSecret) {
    throw new AppError('Server JWT configuration error', 500);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch (err) {
    throw new AppError('Unauthorized: invalid or expired token', 401);
  }

  if (!decoded || !decoded.email) {
    throw new AppError('Unauthorized: invalid token payload', 401);
  }

  const db = await getDb();
  const user = await db.collection('users').findOne({ email: decoded.email });
  if (!user) {
    throw new AppError('Unauthorized: user account not found', 401);
  }

  req.user = {
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role || 'customer',
    image: user.image || '',
    phone: user.phone || '',
    area: user.area || '',
    bio: user.bio || '',
  };

  next();
});

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Unauthorized', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(`Forbidden: requires ${roles.join(' or ')} role`, 403));
    }
    return next();
  };
}

const verifyCustomer = requireRole('customer');
const verifyTechnician = requireRole('technician');
const verifyAdmin = requireRole('admin');

module.exports = {
  verifyToken,
  requireRole,
  verifyCustomer,
  verifyTechnician,
  verifyAdmin,
};
