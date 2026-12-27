const { TIMEZONE } = require('./bookingRules');

// A request nobody accepted before its start time can never happen, so it is cancelled.
// Pass the pool (not a client that is inside a transaction).
// Safe to call as often as you like: it only touches rows that are already overdue.
async function expireStaleRequests(db) {
  const result = await db.query(
    `UPDATE appointments
     SET status = 'cancelled', cancel_reason = 'expired: not accepted before the start time'
     WHERE status = 'requested'
       AND (scheduled_date + start_time) <= (now() AT TIME ZONE $1)`,
    [TIMEZONE]
  );
  return result.rowCount;
}

module.exports = { expireStaleRequests };
