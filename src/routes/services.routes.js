const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../config/db');
const { verifyToken, verifyTechnician } = require('../middleware/auth');
const {
  AppError,
  asyncHandler,
  parseObjectId,
  escapeRegex,
  VALID_CATEGORIES,
  VALID_SERVICE_MODES,
} = require('../utils/errors');

const router = express.Router();

function validateServicePayload(body, isUpdate = false) {
  const errors = [];
  const {
    title,
    category,
    description,
    image,
    basePrice,
    estimatedDuration,
    serviceMode,
    serviceArea,
  } = body || {};

  if (!isUpdate || title !== undefined) {
    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      errors.push('Title must be at least 3 characters');
    }
  }
  if (!isUpdate || category !== undefined) {
    if (!VALID_CATEGORIES.includes(category)) {
      errors.push(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`);
    }
  }
  if (!isUpdate || description !== undefined) {
    if (!description || typeof description !== 'string' || description.trim().length < 15) {
      errors.push('Description must be at least 15 characters');
    }
  }
  if (!isUpdate || basePrice !== undefined) {
    const numPrice = Number(basePrice);
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      errors.push('Base price must be a positive number');
    }
  }
  if (!isUpdate || estimatedDuration !== undefined) {
    if (!estimatedDuration || typeof estimatedDuration !== 'string' || !estimatedDuration.trim()) {
      errors.push('Estimated duration is required');
    }
  }
  if (!isUpdate || serviceMode !== undefined) {
    if (!VALID_SERVICE_MODES.includes(serviceMode)) {
      errors.push(`Service mode must be one of: ${VALID_SERVICE_MODES.join(', ')}`);
    }
  }
  if (!isUpdate || serviceArea !== undefined) {
    if (!serviceArea || typeof serviceArea !== 'string' || !serviceArea.trim()) {
      errors.push('Service area is required');
    }
  }
  if (!isUpdate || image !== undefined) {
    if (!image || typeof image !== 'string' || !image.trim()) {
      errors.push('Service image URL is required');
    }
  }

  if (errors.length > 0) {
    throw new AppError(errors.join('. '), 400);
  }
}

// PUBLIC: GET /api/services
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const {
      search = '',
      category = '',
      serviceMode = '',
      sort = 'newest',
      latest,
    } = req.query;

    const filter = {
      approvalStatus: 'approved',
      isAvailable: true,
    };

    if (search && String(search).trim()) {
      const safe = escapeRegex(String(search).trim());
      const regex = new RegExp(safe, 'i');
      filter.$or = [{ title: regex }, { category: regex }];
    }

    if (category && category !== 'all' && VALID_CATEGORIES.includes(String(category))) {
      filter.category = String(category);
    }

    if (
      serviceMode &&
      serviceMode !== 'all' &&
      VALID_SERVICE_MODES.includes(String(serviceMode))
    ) {
      filter.serviceMode = String(serviceMode);
    }

    if (latest !== undefined) {
      const limitCount = Math.min(Math.max(parseInt(String(latest), 10) || 6, 1), 12);
      const data = await db
        .collection('services')
        .find(filter)
        .sort({ createdAt: -1 })
        .limit(limitCount)
        .toArray();
      return res.json({
        data,
        total: data.length,
        page: 1,
        totalPages: 1,
      });
    }

    const page = Math.max(parseInt(String(req.query.page), 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit), 10) || 9, 1), 50);
    const skip = (page - 1) * limit;

    let sortObj = { createdAt: -1 };
    if (sort === 'price-asc') sortObj = { basePrice: 1, createdAt: -1 };
    else if (sort === 'price-desc') sortObj = { basePrice: -1, createdAt: -1 };

    const collection = db.collection('services');
    const [data, total] = await Promise.all([
      collection.find(filter).sort(sortObj).skip(skip).limit(limit).toArray(),
      collection.countDocuments(filter),
    ]);

    const totalPages = Math.max(Math.ceil(total / limit), 1);

    return res.json({
      data,
      total,
      page,
      totalPages,
    });
  })
);

// TECHNICIAN: GET /api/services/mine/list
router.get(
  '/mine/list',
  verifyToken,
  verifyTechnician,
  asyncHandler(async (req, res) => {
    const db = await getDb();
    const services = await db
      .collection('services')
      .find({ technicianEmail: req.user.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ data: services });
  })
);

// PUBLIC: GET /api/services/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      throw new AppError('Service not found', 404);
    }

    const db = await getDb();
    const service = await db.collection('services').findOne({
      _id: new ObjectId(id),
      approvalStatus: 'approved',
      isAvailable: true,
    });

    if (!service) {
      throw new AppError('Service not found', 404);
    }

    const tech = await db
      .collection('users')
      .findOne({ email: service.technicianEmail });

    const technician = {
      name: tech?.name || service.technicianName,
      photo: tech?.image || '',
      image: tech?.image || '',
      area: tech?.area || service.serviceArea,
      bio: tech?.bio || 'Verified FixMate specialist.',
    };

    res.json({ data: { ...service, technician } });
  })
);

// TECHNICIAN: POST /api/services
router.post(
  '/',
  verifyToken,
  verifyTechnician,
  asyncHandler(async (req, res) => {
    validateServicePayload(req.body, false);

    const {
      title,
      category,
      description,
      image,
      basePrice,
      estimatedDuration,
      serviceMode,
      serviceArea,
    } = req.body;

    const doc = {
      title: title.trim(),
      category,
      description: description.trim(),
      image: image.trim(),
      basePrice: Number(basePrice),
      estimatedDuration: estimatedDuration.trim(),
      serviceMode,
      serviceArea: serviceArea.trim(),
      technicianName: req.user.name,
      technicianEmail: req.user.email,
      approvalStatus: 'pending',
      isAvailable: true,
      createdAt: new Date(),
    };

    const db = await getDb();
    const result = await db.collection('services').insertOne(doc);

    res.status(201).json({
      message: 'Service created and waiting for admin approval',
      data: { ...doc, _id: result.insertedId },
    });
  })
);

// TECHNICIAN: PATCH /api/services/:id
router.patch(
  '/:id',
  verifyToken,
  verifyTechnician,
  asyncHandler(async (req, res) => {
    const serviceId = parseObjectId(req.params.id, 'service ID');
    const db = await getDb();
    const existing = await db.collection('services').findOne({ _id: serviceId });

    if (!existing) {
      throw new AppError('Service not found', 404);
    }
    if (existing.technicianEmail !== req.user.email) {
      throw new AppError('Forbidden: you can only edit your own services', 403);
    }

    validateServicePayload(req.body, true);

    const updates = {
      approvalStatus: 'pending',
      updatedAt: new Date(),
    };
    const allowedFields = [
      'title',
      'category',
      'description',
      'image',
      'estimatedDuration',
      'serviceMode',
      'serviceArea',
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }
    if (req.body.basePrice !== undefined) {
      updates.basePrice = Number(req.body.basePrice);
    }

    await db.collection('services').updateOne({ _id: serviceId }, { $set: updates });
    const updated = await db.collection('services').findOne({ _id: serviceId });

    res.json({
      message: 'Service updated and resubmitted for admin approval',
      data: updated,
    });
  })
);

// TECHNICIAN: DELETE /api/services/:id
router.delete(
  '/:id',
  verifyToken,
  verifyTechnician,
  asyncHandler(async (req, res) => {
    const serviceId = parseObjectId(req.params.id, 'service ID');
    const db = await getDb();
    const existing = await db.collection('services').findOne({ _id: serviceId });

    if (!existing) {
      throw new AppError('Service not found', 404);
    }
    if (existing.technicianEmail !== req.user.email) {
      throw new AppError('Forbidden: you can only delete your own services', 403);
    }

    await db.collection('services').deleteOne({ _id: serviceId });
    res.json({ message: 'Service deleted successfully' });
  })
);

// TECHNICIAN: PATCH /api/services/:id/availability
router.patch(
  '/:id/availability',
  verifyToken,
  verifyTechnician,
  asyncHandler(async (req, res) => {
    const serviceId = parseObjectId(req.params.id, 'service ID');
    const db = await getDb();
    const existing = await db.collection('services').findOne({ _id: serviceId });

    if (!existing) {
      throw new AppError('Service not found', 404);
    }
    if (existing.technicianEmail !== req.user.email) {
      throw new AppError('Forbidden: you can only update your own services', 403);
    }

    const nextAvailability =
      typeof req.body?.isAvailable === 'boolean'
        ? req.body.isAvailable
        : !existing.isAvailable;

    await db
      .collection('services')
      .updateOne({ _id: serviceId }, { $set: { isAvailable: nextAvailability } });

    res.json({
      message: `Service marked as ${nextAvailability ? 'available' : 'unavailable'}`,
      data: { _id: existing._id, isAvailable: nextAvailability },
    });
  })
);

module.exports = router;
