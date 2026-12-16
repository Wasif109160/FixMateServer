const express = require('express');
const { getDb } = require('../config/db');
const { verifyToken, verifyCustomer, verifyTechnician } = require('../middleware/auth');
const { AppError, asyncHandler, parseObjectId } = require('../utils/errors');

const router = express.Router();

const ACTIVE_BOOKING_STATUSES = ['requested', 'accepted', 'in-progress'];
const TECHNICIAN_TRANSITIONS = {
  requested: ['accepted', 'rejected'],
  accepted: ['in-progress'],
  'in-progress': ['completed'],
};

function isTodayOrFuture(dateStr) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(parsed);
  target.setHours(0, 0, 0, 0);
  return target >= today;
}

// CUSTOMER: POST /api/bookings
router.post(
  '/',
  verifyToken,
  verifyCustomer,
  asyncHandler(async (req, res) => {
    const { serviceId, customerPhone, address, preferredDate, problemDescription } =
      req.body || {};

    const svcObjId = parseObjectId(serviceId, 'service ID');

    if (!customerPhone || typeof customerPhone !== 'string' || customerPhone.trim().length < 6) {
      throw new AppError('Valid phone number is required', 400);
    }
    if (!address || typeof address !== 'string' || address.trim().length < 5) {
      throw new AppError('Service address is required', 400);
    }
    if (!preferredDate || !isTodayOrFuture(preferredDate)) {
      throw new AppError('Preferred date must be today or a future date', 400);
    }
    if (
      !problemDescription ||
      typeof problemDescription !== 'string' ||
      problemDescription.trim().length < 20
    ) {
      throw new AppError('Problem description must be at least 20 characters', 400);
    }

    const db = await getDb();
    const service = await db.collection('services').findOne({
      _id: svcObjId,
      approvalStatus: 'approved',
      isAvailable: true,
    });

    if (!service) {
      throw new AppError('Service not found or currently unavailable', 404);
    }

    if (service.technicianEmail === req.user.email) {
      throw new AppError('You cannot book your own service', 403);
    }

    const duplicate = await db.collection('bookings').findOne({
      serviceId: svcObjId.toString(),
      customerEmail: req.user.email,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    });

    if (duplicate) {
      throw new AppError(
        'You already have an active request for this service',
        409
      );
    }

    const now = new Date();
    const bookingDoc = {
      serviceId: svcObjId.toString(),
      serviceTitle: service.title,
      serviceImage: service.image,
      category: service.category,
      basePrice: Number(service.basePrice),
      technicianName: service.technicianName,
      technicianEmail: service.technicianEmail,
      customerName: req.user.name,
      customerEmail: req.user.email,
      customerPhone: customerPhone.trim(),
      address: address.trim(),
      preferredDate: new Date(preferredDate),
      problemDescription: problemDescription.trim(),
      status: 'requested',
      finalAmount: Number(service.basePrice),
      paymentStatus: 'unpaid',
      statusHistory: [{ status: 'requested', changedAt: now }],
      createdAt: now,
    };

    const result = await db.collection('bookings').insertOne(bookingDoc);
    res.status(201).json({
      message: 'Repair request submitted successfully',
      data: { ...bookingDoc, _id: result.insertedId },
    });
  })
);

// CUSTOMER: GET /api/bookings/my
router.get(
  '/my',
  verifyToken,
  verifyCustomer,
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const bookings = await db
      .collection('bookings')
      .find({ customerEmail: req.user.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ data: bookings });
  })
);

// CUSTOMER: PATCH /api/bookings/:id/cancel
router.patch(
  '/:id/cancel',
  verifyToken,
  verifyCustomer,
  asyncHandler(async (req, res) => {
    const bookingId = parseObjectId(req.params.id, 'booking ID');
    const db = await getDb();
    const booking = await db.collection('bookings').findOne({ _id: bookingId });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }
    if (booking.customerEmail !== req.user.email) {
      throw new AppError('Forbidden: you can only cancel your own bookings', 403);
    }
    if (booking.status !== 'requested') {
      throw new AppError(
        `Cannot cancel booking in '${booking.status}' status`,
        400
      );
    }

    const now = new Date();
    await db.collection('bookings').updateOne(
      { _id: bookingId },
      {
        $set: { status: 'cancelled' },
        $push: { statusHistory: { status: 'cancelled', changedAt: now } },
      }
    );

    const updated = await db.collection('bookings').findOne({ _id: bookingId });
    res.json({ message: 'Booking cancelled', data: updated });
  })
);

// TECHNICIAN: GET /api/bookings/technician
router.get(
  '/technician',
  verifyToken,
  verifyTechnician,
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const filter = { technicianEmail: req.user.email };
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

// TECHNICIAN: PATCH /api/bookings/:id/status
router.patch(
  '/:id/status',
  verifyToken,
  verifyTechnician,
  asyncHandler(async (req, res) => {
    const bookingId = parseObjectId(req.params.id, 'booking ID');
    const { status, finalAmount } = req.body || {};

    if (!status || typeof status !== 'string') {
      throw new AppError('Target status is required', 400);
    }

    const db = await getDb();
    const booking = await db.collection('bookings').findOne({ _id: bookingId });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }
    if (booking.technicianEmail !== req.user.email) {
      throw new AppError(
        'Forbidden: you can only update bookings assigned to you',
        403
      );
    }

    const allowedNext = TECHNICIAN_TRANSITIONS[booking.status] || [];
    if (!allowedNext.includes(status)) {
      throw new AppError(
        `Invalid status transition from '${booking.status}' to '${status}'`,
        400
      );
    }

    const updateSet = { status };
    if (status === 'completed') {
      const amountNum = Number(finalAmount);
      if (!Number.isFinite(amountNum) || amountNum <= 0) {
        throw new AppError(
          'finalAmount must be a positive number when marking a job completed',
          400
        );
      }
      updateSet.finalAmount = Math.round(amountNum * 100) / 100;
    }

    const now = new Date();
    await db.collection('bookings').updateOne(
      { _id: bookingId },
      {
        $set: updateSet,
        $push: { statusHistory: { status, changedAt: now } },
      }
    );

    const updated = await db.collection('bookings').findOne({ _id: bookingId });
    res.json({
      message: `Booking marked as ${status}`,
      data: updated,
    });
  })
);

module.exports = router;
