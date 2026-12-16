const express = require('express');
const { stripeWebhookSecret } = require('../config/env');
const { getStripeClient, finalizePayment } = require('../services/payment.service');

const router = express.Router();

// POST /api/webhooks/stripe (must be mounted BEFORE express.json())
router.post(
  '/stripe',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const sig = req.headers['stripe-signature'];
    if (!sig || !stripeWebhookSecret) {
      return res.status(400).json({ error: 'Missing webhook signature or secret' });
    }

    let event;
    try {
      const stripe = getStripeClient();
      event = stripe.webhooks.constructEvent(req.body, sig, stripeWebhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).json({ error: `Webhook Error: ${err.message}` });
    }

    if (event.type === 'checkout.session.completed') {
      try {
        await finalizePayment(event.data.object);
      } catch (err) {
        console.error('Webhook finalizePayment error:', err.message);
        return res.status(500).json({ error: 'Failed to finalize payment' });
      }
    }

    return res.json({ received: true });
  }
);

module.exports = router;
