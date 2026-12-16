const express = require('express');
const { getDb } = require('../config/db');
const { asyncHandler } = require('../utils/errors');

const router = express.Router();

// PUBLIC: GET /api/stats
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const [totalServices, totalTechnicians, completedRepairs, totalCustomers] =
      await Promise.all([
        db
          .collection('services')
          .countDocuments({ approvalStatus: 'approved', isAvailable: true }),
        db.collection('users').countDocuments({ role: 'technician' }),
        db.collection('bookings').countDocuments({ status: 'completed' }),
        db.collection('users').countDocuments({ role: 'customer' }),
      ]);

    res.json({
      data: {
        totalServices,
        totalTechnicians,
        completedRepairs,
        totalCustomers,
      },
    });
  })
);

module.exports = router;
