const express = require('express');
const { getDb } = require('../config/db');
const { allowedOrigins } = require('../config/env');
const { verifyToken, verifyCustomer } = require('../middleware/auth');
const { AppError, asyncHandler, parseObjectId } = require('../utils/errors');
const { getStripeClient, finalizePayment } = require('../services/payment.service');

const router = express.Router();

// CUSTOMER: POST /api/payments/create-checkout-session
router.post(
  '/create-checkout-session',
  verifyToken,
  verifyCustomer,
  asyncHandler(async (req, res) => {
    const { bookingId } = req.body || {};
    const bookingObjId = parseObjectId(bookingId, 'booking ID');

    const db = await getDb();
    const booking = await db.collection('bookings').findOne({ _id: bookingObjId });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }
    if (booking.customerEmail !== req.user.email) {
      throw new AppError('Forbidden: you can only pay for your own booking', 403);
    }
    if (booking.status !== 'completed') {
      throw new AppError('Booking must be completed before payment', 400);
    }
    if (booking.paymentStatus === 'paid') {
      throw new AppError('Booking has already been paid', 400);
    }

    const unitAmount = Math.round(Number(booking.finalAmount) * 100);
    if (!Number.isFinite(unitAmount) || unitAmount <= 0) {
      throw new AppError('Invalid booking final amount', 400);
    }

    const clientOrigin = allowedOrigins[0] || 'http://localhost:3000';
    const stripe = getStripeClient();

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: req.user.email,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: booking.serviceTitle,
              description: `Repair by ${booking.technicianName}`,
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: booking._id.toString(),
        customerEmail: req.user.email,
      },
      success_url: `${clientOrigin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientOrigin}/payment/cancel`,
    });

    res.json({
      url: session.url,
      sessionId: session.id,
    });
  })
);

// CUSTOMER: GET /api/payments/verify?session_id=...
router.get(
  '/verify',
  verifyToken,
  verifyCustomer,
  asyncHandler(async (req, res) => {
    const sessionId = req.query.session_id;
    if (!sessionId || typeof sessionId !== 'string') {
      throw new AppError('session_id query parameter is required', 400);
    }

    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (!session) {
      throw new AppError('Stripe session not found', 404);
    }

    if (
      session.metadata?.customerEmail &&
      session.metadata.customerEmail !== req.user.email
    ) {
      throw new AppError('Forbidden: payment does not belong to you', 403);
    }

    const payment = await finalizePayment(session);
    if (payment.customerEmail !== req.user.email) {
      throw new AppError('Forbidden: payment does not belong to you', 403);
    }

    res.json({
      message: 'Payment verified successfully',
      data: payment,
    });
  })
);

// CUSTOMER: GET /api/payments/my
router.get(
  '/my',
  verifyToken,
  verifyCustomer,
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const payments = await db
      .collection('payments')
      .find({ customerEmail: req.user.email })
      .sort({ paidAt: -1 })
      .toArray();
    res.json({ data: payments });
  })
);

module.exports = router;
