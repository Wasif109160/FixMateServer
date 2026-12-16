const express = require('express');
const { getDb } = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../utils/errors');

const router = express.Router();

// ANY LOGGED-IN: PATCH /api/users/profile
router.patch(
  '/profile',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { name, phone, area, bio, image } = req.body || {};
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        throw new AppError('Name must be at least 2 characters', 400);
      }
      updates.name = name.trim();
    }
    if (phone !== undefined) {
      updates.phone = String(phone).trim();
    }
    if (area !== undefined) {
      updates.area = String(area).trim();
    }
    if (bio !== undefined) {
      updates.bio = String(bio).trim();
    }
    if (image !== undefined) {
      updates.image = String(image).trim();
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError('No valid profile fields provided', 400);
    }

    updates.updatedAt = new Date();

    const db = await getDb();
    await db.collection('users').updateOne({ email: req.user.email }, { $set: updates });
    const updatedUser = await db.collection('users').findOne({ email: req.user.email });

    res.json({
      message: 'Profile updated successfully',
      data: {
        _id: updatedUser._id.toString(),
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        image: updatedUser.image || '',
        phone: updatedUser.phone || '',
        area: updatedUser.area || '',
        bio: updatedUser.bio || '',
      },
    });
  })
);

module.exports = router;
