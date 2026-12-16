const Stripe = require('stripe');
const { ObjectId } = require('mongodb');
const { getDb } = require('../config/db');
const { stripeSecretKey } = require('../config/env');
const { AppError } = require('../utils/errors');

function getStripeClient() {
  if (!stripeSecretKey) {
    throw new AppError('Stripe secret key is not configured', 500);
  }
  return new Stripe(stripeSecretKey);
}

async function finalizePayment(session) {
  if (!session || session.payment_status !== 'paid') {
    throw new AppError('Payment is not completed', 400);
  }

  const bookingId = session.metadata?.bookingId;
  if (!bookingId || !ObjectId.isValid(bookingId)) {
    throw new AppError('Invalid booking metadata on Stripe session', 400);
  }

  const db = await getDb();
  const bookingObjId = new ObjectId(bookingId);
  const booking = await db.collection('bookings').findOne({ _id: bookingObjId });
  if (!booking) {
    throw new AppError('Booking not found for payment', 404);
  }

  const transactionId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id || session.id;

  const amount =
    typeof session.amount_total === 'number'
      ? Math.round(session.amount_total) / 100
      : Number(booking.finalAmount);

  const now = new Date();
  const paymentDoc = {
    bookingId: booking._id.toString(),
    serviceTitle: booking.serviceTitle,
    customerName: booking.customerName,
    customerEmail: booking.customerEmail,
    technicianName: booking.technicianName,
    technicianEmail: booking.technicianEmail,
    amount,
    currency: session.currency || 'usd',
    transactionId,
    stripeSessionId: session.id,
    paymentStatus: 'paid',
    paidAt: now,
  };

  await db.collection('payments').updateOne(
    { stripeSessionId: session.id },
    { $setOnInsert: paymentDoc },
    { upsert: true }
  );

  await db.collection('bookings').updateOne(
    { _id: bookingObjId, paymentStatus: { $ne: 'paid' } },
    { $set: { paymentStatus: 'paid' } }
  );

  const savedPayment = await db
    .collection('payments')
    .findOne({ stripeSessionId: session.id });

  return savedPayment;
}

module.exports = {
  getStripeClient,
  finalizePayment,
};
