const test = require('node:test');
const assert = require('node:assert/strict');
const {
  canTransitionStatus,
  isTodayOrFuture,
} = require('../src/utils/bookingRules');

test('booking status pipeline allows valid transitions only', () => {
  assert.equal(canTransitionStatus('requested', 'accepted'), true);
  assert.equal(canTransitionStatus('requested', 'rejected'), true);
  assert.equal(canTransitionStatus('accepted', 'in-progress'), true);
  assert.equal(canTransitionStatus('in-progress', 'completed'), true);

  // Invalid transitions
  assert.equal(canTransitionStatus('requested', 'completed'), false);
  assert.equal(canTransitionStatus('accepted', 'rejected'), false);
  assert.equal(canTransitionStatus('completed', 'in-progress'), false);
  assert.equal(canTransitionStatus('cancelled', 'accepted'), false);
  assert.equal(canTransitionStatus('rejected', 'accepted'), false);
});

test('isTodayOrFuture rejects past dates and accepts today/future', () => {
  const today = new Date().toISOString().slice(0, 10);
  const future = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
  assert.equal(isTodayOrFuture(today), true);
  assert.equal(isTodayOrFuture(future), true);
  assert.equal(isTodayOrFuture('2020-01-01'), false);
  assert.equal(isTodayOrFuture('invalid-date'), false);
});
