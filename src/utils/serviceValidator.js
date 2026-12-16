const { AppError, VALID_CATEGORIES, VALID_SERVICE_MODES } = require('./errors');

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

module.exports = { validateServicePayload };
