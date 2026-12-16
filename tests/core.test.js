const test = require('node:test');
const assert = require('node:assert/strict');
const {
  AppError,
  parseObjectId,
  escapeRegex,
  VALID_CATEGORIES,
  VALID_SERVICE_MODES,
} = require('../src/utils/errors');

test('escapeRegex escapes special regex characters', () => {
  assert.equal(escapeRegex('AC (Split) + $100?'), 'AC \\(Split\\) \\+ \\$100\\?');
});

test('parseObjectId throws AppError(400) on invalid ID', () => {
  assert.throws(
    () => parseObjectId('not-a-valid-id', 'service ID'),
    (err) => err instanceof AppError && err.statusCode === 400
  );
});

test('parseObjectId returns ObjectId for valid 24-char hex', () => {
  const oid = parseObjectId('507f1f77bcf86cd799439011');
  assert.equal(oid.toString(), '507f1f77bcf86cd799439011');
});

test('VALID_CATEGORIES includes all 7 required categories', () => {
  assert.equal(VALID_CATEGORIES.length, 7);
  assert.ok(VALID_CATEGORIES.includes('Smartphone'));
  assert.ok(VALID_CATEGORIES.includes('Electrical'));
});

test('VALID_SERVICE_MODES has Home Visit and Shop Drop-off', () => {
  assert.deepEqual(VALID_SERVICE_MODES, ['Home Visit', 'Shop Drop-off']);
});
