const express = require('express');
const { getDb } = require('../config/db');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const { AppError, asyncHandler, parseObjectId } = require('../utils/errors');

const router = express.Router();

router.use(verifyToken, verifyAdmin);

const VALID_ROLES = ['customer', 'technician', 'admin'];
const VALID_APPROVALS = ['approved', 'rejected'];

// GET /api/admin/users
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const users = await db
      .collection('users')
      .find({}, { projection: { password: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ data: users });
  })
);

// PATCH /api/admin/users/:id/role
router.patch(
  '/users/:id/role',
  asyncHandler(async (req, res) => {
    const userId = parseObjectId(req.params.id, 'user ID');
    const { role } = req.body || {};

    if (!VALID_ROLES.includes(role)) {
      throw new AppError(`Role must be one of: ${VALID_ROLES.join(', ')}`, 400);
    }

    if (userId.toString() === req.user._id) {
      throw new AppError('Admin cannot change their own role', 403);
    }

    const db = await getDb();
    const target = await db.collection('users').findOne({ _id: userId });
    if (!target) {
      throw new AppError('User not found', 404);
    }

    await db
      .collection('users')
      .updateOne({ _id: userId }, { $set: { role, updatedAt: new Date() } });

    const updated = await db.collection('users').findOne({ _id: userId });
    res.json({ message: `User role updated to ${role}`, data: updated });
  })
);

// GET /api/admin/services
router.get(
  '/services',
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const { approvalStatus } = req.query;
    const filter = {};
    if (approvalStatus && approvalStatus !== 'all') {
      filter.approvalStatus = String(approvalStatus);
    }

    const services = await db
      .collection('services')
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    res.json({ data: services });
  })
);

// PATCH /api/admin/services/:id/approval
router.patch(
  '/services/:id/approval',
  asyncHandler(async (req, res) => {
    const serviceId = parseObjectId(req.params.id, 'service ID');
    const { approvalStatus } = req.body || {};

    if (!VALID_APPROVALS.includes(approvalStatus)) {
      throw new AppError(
        `approvalStatus must be one of: ${VALID_APPROVALS.join(', ')}`,
        400
      );
    }

    const db = await getDb();
    const existing = await db.collection('services').findOne({ _id: serviceId });
    if (!existing) {
      throw new AppError('Service not found', 404);
    }

    await db.collection('services').updateOne(
      { _id: serviceId },
      { $set: { approvalStatus, updatedAt: new Date() } }
    );

    const updated = await db.collection('services').findOne({ _id: serviceId });
    res.json({ message: `Service ${approvalStatus}`, data: updated });
  })
);

// GET /api/admin/bookings
router.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = String(req.query.status);
    }

    const bookings = await db
      .collection('bookings')
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ data: bookings });
  })
);

// GET /api/admin/payments
router.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const payments = await db
      .collection('payments')
      .find({})
      .sort({ paidAt: -1 })
      .toArray();

    const totalRevenue = payments.reduce(
      (sum, p) => sum + (Number(p.amount) || 0),
      0
    );

    res.json({
      data: payments,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
    });
  })
);

// GET /api/admin/stats
router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const db = await getDb();

    const [
      totalUsers,
      totalTechnicians,
      pendingServices,
      bookings,
      payments,
      users,
    ] = await Promise.all([
      db.collection('users').countDocuments(),
      db.collection('users').countDocuments({ role: 'technician' }),
      db.collection('services').countDocuments({ approvalStatus: 'pending' }),
      db.collection('bookings').find({}, { projection: { status: 1 } }).toArray(),
      db.collection('payments').find({}, { projection: { amount: 1, paidAt: 1 } }).toArray(),
      db.collection('users').find({}, { projection: { role: 1 } }).toArray(),
    ]);

    const statusCountsMap = {};
    for (const b of bookings) {
      statusCountsMap[b.status] = (statusCountsMap[b.status] || 0) + 1;
    }
    const bookingsByStatus = [
      'requested',
      'accepted',
      'in-progress',
      'completed',
      'rejected',
      'cancelled',
    ].map((status) => ({
      status,
      count: statusCountsMap[status] || 0,
    }));

    const roleCountsMap = { customer: 0, technician: 0, admin: 0 };
    for (const u of users) {
      const r = u.role || 'customer';
      roleCountsMap[r] = (roleCountsMap[r] || 0) + 1;
    }
    const usersByRole = Object.entries(roleCountsMap).map(([role, count]) => ({
      role,
      count,
    }));

    const monthMap = {};
    let totalRevenue = 0;
    for (const p of payments) {
      const amt = Number(p.amount) || 0;
      totalRevenue += amt;
      const d = p.paidAt ? new Date(p.paidAt) : new Date();
      const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      monthMap[key] = Math.round(((monthMap[key] || 0) + amt) * 100) / 100;
    }
    const revenueByMonth = Object.entries(monthMap).map(([month, revenue]) => ({
      month,
      revenue,
    }));

    res.json({
      data: {
        totalUsers,
        totalTechnicians,
        pendingServices,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        bookingsByStatus,
        revenueByMonth,
        usersByRole,
      },
    });
  })
);

module.exports = router;
