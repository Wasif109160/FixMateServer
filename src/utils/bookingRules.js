const ACTIVE_BOOKING_STATUSES = ['requested', 'accepted', 'in-progress'];

const TECHNICIAN_TRANSITIONS = {
  requested: ['accepted', 'rejected'],
  accepted: ['in-progress'],
  'in-progress': ['completed'],
};

function canTransitionStatus(currentStatus, nextStatus) {
  const allowed = TECHNICIAN_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

function isTodayOrFuture(dateStr) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(parsed);
  target.setHours(0, 0, 0, 0);
  return target >= today;
}

module.exports = {
  ACTIVE_BOOKING_STATUSES,
  TECHNICIAN_TRANSITIONS,
  canTransitionStatus,
  isTodayOrFuture,
};
