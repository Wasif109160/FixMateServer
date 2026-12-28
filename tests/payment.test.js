const test = require('node:test');
const assert = require('node:assert/strict');
const { ObjectId } = require('mongodb');

test('finalizePayment is idempotent across duplicate verify/webhook calls', async () => {
  const dbModulePath = require.resolve('../src/config/db');
  const originalDbModule = require.cache[dbModulePath];

  const bookingId = new ObjectId();
  const bookingsStore = [
    {
      _id: bookingId,
      serviceTitle: 'AC Deep Cleaning',
      customerName: 'Sophia Lin',
      customerEmail: 'customer1@fixmate.io',
      technicianName: 'Daniel Okafor',
      technicianEmail: 'tech2@fixmate.io',
      finalAmount: 79,
      status: 'completed',
      paymentStatus: 'unpaid',
    },
  ];
  const paymentsStore = [];

  require.cache[dbModulePath] = {
    id: dbModulePath,
    filename: dbModulePath,
    loaded: true,
    exports: {
      getDb: async () => ({
        collection: (name) => {
          if (name === 'bookings') {
            return {
              findOne: async (q) =>
                bookingsStore.find((b) => b._id.equals(q._id)) || null,
              updateOne: async (q, update) => {
                const b = bookingsStore.find((item) => item._id.equals(q._id));
                if (b && b.paymentStatus !== 'paid') {
                  Object.assign(b, update.$set);
                }
              },
            };
          }
          if (name === 'payments') {
            return {
              updateOne: async (q, update, opts) => {
                const existing = paymentsStore.find(
                  (p) => p.stripeSessionId === q.stripeSessionId
                );
                if (!existing && opts?.upsert) {
                  paymentsStore.push({
                    _id: new ObjectId(),
                    ...update.$setOnInsert,
                  });
                }
              },
              findOne: async (q) =>
                paymentsStore.find((p) => p.stripeSessionId === q.stripeSessionId) ||
                null,
            };
          }
          return {};
        },
      }),
    },
  };

  delete require.cache[require.resolve('../src/services/payment.service')];
  const { finalizePayment } = require('../src/services/payment.service');

  try {
    const stripeSession = {
      id: 'cs_test_idempotent_123',
      payment_status: 'paid',
      payment_intent: 'pi_test_123',
      amount_total: 7900,
      currency: 'usd',
      metadata: {
        bookingId: bookingId.toString(),
        customerEmail: 'customer1@fixmate.io',
      },
    };

    const p1 = await finalizePayment(stripeSession);
    const p2 = await finalizePayment(stripeSession);

    assert.equal(paymentsStore.length, 1);
    assert.equal(p1.stripeSessionId, 'cs_test_idempotent_123');
    assert.equal(p2.stripeSessionId, 'cs_test_idempotent_123');
    assert.equal(p1.amount, 79);
    assert.equal(bookingsStore[0].paymentStatus, 'paid');

    // Unpaid session must throw 400
    await assert.rejects(
      () => finalizePayment({ ...stripeSession, payment_status: 'unpaid' }),
      (err) => err.statusCode === 400
    );
  } finally {
    if (originalDbModule) {
      require.cache[dbModulePath] = originalDbModule;
    } else {
      delete require.cache[dbModulePath];
    }
    delete require.cache[require.resolve('../src/services/payment.service')];
  }
});
