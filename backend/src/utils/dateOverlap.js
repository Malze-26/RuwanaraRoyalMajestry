/**
 * Shared date & time overlap helpers for RoomBookings (Member 4)
 * and HallReservations (Member 5).
 */

/**
 * Check if two date ranges [startA, endA) and [startB, endB) overlap.
 * Note: Back-to-back check-out and check-in on the same day do NOT overlap.
 */
function hasDateRangeOverlap(startA, endA, startB, endB) {
  const aStart = new Date(startA).getTime();
  const aEnd = new Date(endA).getTime();
  const bStart = new Date(startB).getTime();
  const bEnd = new Date(endB).getTime();

  return aStart < bEnd && aEnd > bStart;
}

/**
 * Check if two time windows [startA, endA) and [startB, endB) overlap on the same date.
 */
function hasTimeWindowOverlap(startA, endA, startB, endB) {
  return hasDateRangeOverlap(startA, endA, startB, endB);
}

module.exports = {
  hasDateRangeOverlap,
  hasTimeWindowOverlap,
};
