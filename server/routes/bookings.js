const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/requireAuth');
const { TIMEZONE, computeTiming } = require('../utils/bookingRules');
const { expireStaleRequests } = require('../utils/expireRequests');

const router = express.Router();
router.use(requireAuth);

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// A rule was broken: carries the HTTP status and message to send back.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Who may move a booking from one status to another.
// Anything not listed here is refused.
const RULES = {
  resident: { requested: ['cancelled'], confirmed: ['cancelled'] },
  professional: { requested: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'] },
};

const CANCEL_REASON = {
  resident: 'cancelled by resident',
  professional_requested: 'declined by professional',
  professional_confirmed: 'cancelled by professional',
};

// Columns the screens need. to_char keeps dates and times as plain text,
// so the driver does not shift them by a timezone.
const SELECT_FIELDS = `
  a.id,
  to_char(a.scheduled_date, 'YYYY-MM-DD') AS date,
  to_char(a.start_time, 'HH24:MI') AS start,
  to_char(a.end_time, 'HH24:MI') AS "end",
  a.status, a.note, a.cancel_reason, a.created_at,
  pu.name AS professional_name, p.profession,
  ru.name AS resident_name, r.wing, r.flat, b.name AS building`;

const FROM_JOINS = `
  FROM appointments a
  JOIN users pu ON pu.id = a.professional_id
  JOIN professionals p ON p.user_id = a.professional_id
  JOIN users ru ON ru.id = a.resident_id
  JOIN residents r ON r.user_id = a.resident_id
  JOIN buildings b ON b.id = r.building_id`;

function isRealDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  return new Date(`${str}T00:00:00Z`).toISOString().slice(0, 10) === str;
}

// Turns a database error into a friendly reply, if it is one of our rules.
function replyForDbError(err, res) {
  if (err.code === '23P01' && err.constraint === 'one_visitor_per_flat') {
    res.status(409).json({ error: 'your flat already has a visit booked at that time' });
    return true;
  }
  if (err.code === '23P01' && err.constraint === 'provider_no_double_confirm') {
    res.status(409).json({ error: 'you already have a confirmed booking at that time' });
    return true;
  }
  if (err.code === '23505' && err.constraint === 'one_booking_per_day') {
    res.status(409).json({ error: 'you already have a booking with this professional on that day' });
    return true;
  }
  return false;
}

// ---------- create a booking request ----------
router.post('/', async (req, res) => {
  const professionalId = parseInt(req.body.professionalId, 10);
  const date = text(req.body.date);
  const startTime = text(req.body.startTime);
  const durationMinutes = Number(req.body.durationMinutes);
  const note = text(req.body.note);

  if (Number.isNaN(professionalId)) {
    return res.status(400).json({ error: 'choose a professional' });
  }
  if (!isRealDate(date)) {
    return res.status(400).json({ error: 'choose a valid date' });
  }
  if (note.length > 300) {
    return res.status(400).json({ error: 'note is too long (300 characters at most)' });
  }
  const timing = computeTiming(startTime, durationMinutes);
  if (timing.error) {
    return res.status(400).json({ error: timing.error });
  }

  const client = await pool.connect();
  try {
    await expireStaleRequests(pool);
    await client.query('BEGIN');

    // only an approved resident can book
    const me = await client.query(
      `SELECT u.role, r.status, r.building_id, r.wing, r.flat
       FROM users u LEFT JOIN residents r ON r.user_id = u.id
       WHERE u.id = $1`,
      [req.userId]
    );
    const resident = me.rows[0];
    if (!resident || resident.role !== 'resident') {
      throw new HttpError(403, 'residents only');
    }
    if (resident.status !== 'approved') {
      throw new HttpError(403, 'your account is not approved yet');
    }

    // the professional must be approved for THIS resident's building
    const allowed = await client.query(
      `SELECT 1 FROM building_professionals
       WHERE building_id = $1 AND professional_id = $2 AND status = 'approved'`,
      [resident.building_id, professionalId]
    );
    if (allowed.rowCount === 0) {
      throw new HttpError(403, 'this professional is not available in your building');
    }

    // Lock this professional's row. Two people booking (or the professional confirming)
    // at the same moment now go one after another instead of racing.
    await client.query('SELECT user_id FROM professionals WHERE user_id = $1 FOR UPDATE', [
      professionalId,
    ]);

    // the visit must start in the future (in the app's timezone, not the server's)
    const future = await client.query(
      'SELECT ($1::date + $2::time) > (now() AT TIME ZONE $3) AS ok',
      [date, timing.start, TIMEZONE]
    );
    if (!future.rows[0].ok) {
      throw new HttpError(400, 'choose a time in the future');
    }

    // a confirmed booking blocks the slot for everyone else
    const busy = await client.query(
      `SELECT 1 FROM appointments
       WHERE professional_id = $1 AND status = 'confirmed'
         AND scheduled_date = $2 AND start_time < $4 AND end_time > $3`,
      [professionalId, date, timing.start, timing.end]
    );
    if (busy.rowCount > 0) {
      throw new HttpError(409, 'this professional is already booked at that time');
    }

    const unit = `${(resident.wing || '').toLowerCase()}-${resident.flat.toLowerCase()}`;
    const result = await client.query(
      `INSERT INTO appointments
         (resident_id, professional_id, scheduled_date, start_time, end_time,
          status, note, building_id, unit)
       VALUES ($1, $2, $3, $4, $5, 'requested', $6, $7, $8)
       RETURNING id`,
      [req.userId, professionalId, date, timing.start, timing.end, note || null,
       resident.building_id, unit]
    );

    await client.query('COMMIT');
    res.status(201).json({ id: result.rows[0].id, start: timing.start, end: timing.end });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message });
    }
    if (replyForDbError(err, res)) return;
    if (err.code === '23503') {
      return res.status(400).json({ error: 'that professional does not exist' });
    }
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  } finally {
    client.release();
  }
});

// ---------- my bookings (a resident sees theirs, a professional sees theirs) ----------
router.get('/mine', async (req, res) => {
  try {
    await expireStaleRequests(pool);
    const me = await pool.query('SELECT role FROM users WHERE id = $1', [req.userId]);
    const role = me.rows[0] && me.rows[0].role;
    const column = role === 'resident' ? 'a.resident_id' : role === 'professional' ? 'a.professional_id' : null;
    if (!column) return res.json([]);

    const result = await pool.query(
      `SELECT ${SELECT_FIELDS} ${FROM_JOINS}
       WHERE ${column} = $1
       ORDER BY a.scheduled_date, a.start_time`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

// ---------- what would happen if the professional confirmed this request? ----------
// Lists the other pending requests that overlap it (they get declined on confirm),
// oldest first, so the professional can see who asked first.
router.get('/:id/conflicts', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'invalid booking' });

  try {
    await expireStaleRequests(pool);
    const own = await pool.query(
      `SELECT professional_id, status, created_at,
              to_char(scheduled_date, 'YYYY-MM-DD') AS date,
              to_char(start_time, 'HH24:MI') AS start,
              to_char(end_time, 'HH24:MI') AS "end"
       FROM appointments WHERE id = $1`,
      [id]
    );
    const booking = own.rows[0];
    if (!booking || booking.professional_id !== req.userId) {
      return res.status(404).json({ error: 'booking not found' });
    }
    if (booking.status !== 'requested') {
      return res.status(409).json({ error: 'this booking is not waiting for a reply' });
    }

    const others = await pool.query(
      `SELECT o.id, o.created_at,
              to_char(o.start_time, 'HH24:MI') AS start,
              to_char(o.end_time, 'HH24:MI') AS "end",
              ru.name AS resident_name, r.wing, r.flat
       FROM appointments o
       JOIN users ru ON ru.id = o.resident_id
       JOIN residents r ON r.user_id = o.resident_id
       WHERE o.professional_id = $1 AND o.id <> $2 AND o.status = 'requested'
         AND o.scheduled_date = $3 AND o.start_time < $5 AND o.end_time > $4
       ORDER BY o.created_at, o.id`,
      [req.userId, id, booking.date, booking.start, booking.end]
    );

    const earlierCount = others.rows.filter((o) => o.created_at < booking.created_at).length;
    res.json({
      requestedAt: booking.created_at,
      earlierCount,
      overlapping: others.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

// ---------- change a booking's status ----------
router.patch('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const status = text(req.body.status);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'invalid booking' });
  if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'invalid status' });
  }

  const client = await pool.connect();
  try {
    // done before the transaction on purpose, so it never waits on the locks below
    await expireStaleRequests(pool);
    await client.query('BEGIN');

    // first look: who is involved? (no lock yet)
    const first = await client.query(
      'SELECT resident_id, professional_id FROM appointments WHERE id = $1',
      [id]
    );
    if (!first.rows[0]) throw new HttpError(404, 'booking not found');

    // Same lock order as the POST route: professional first, then the booking.
    await client.query('SELECT user_id FROM professionals WHERE user_id = $1 FOR UPDATE', [
      first.rows[0].professional_id,
    ]);
    const found = await client.query(
      `SELECT resident_id, professional_id, status, cancel_reason,
              to_char(scheduled_date, 'YYYY-MM-DD') AS date,
              to_char(start_time, 'HH24:MI') AS start,
              to_char(end_time, 'HH24:MI') AS "end"
       FROM appointments WHERE id = $1 FOR UPDATE`,
      [id]
    );
    const booking = found.rows[0];

    // you can only touch bookings you are part of; otherwise it "does not exist" for you
    let actor = null;
    if (booking.resident_id === req.userId) actor = 'resident';
    if (booking.professional_id === req.userId) actor = 'professional';
    if (!actor) throw new HttpError(404, 'booking not found');

    if (booking.status === 'cancelled' && (booking.cancel_reason || '').startsWith('expired')) {
      throw new HttpError(409, 'this request expired because its start time has passed');
    }

    const allowedNext = (RULES[actor][booking.status] || []);
    if (!allowedNext.includes(status)) {
      throw new HttpError(409, `a ${booking.status} booking cannot be changed to ${status} by you`);
    }

    let declined = 0;
    if (status === 'confirmed') {
      // the visit may have started in the last few seconds, after the sweep above
      const late = await client.query(
        'SELECT ($1::date + $2::time) <= (now() AT TIME ZONE $3) AS passed',
        [booking.date, booking.start, TIMEZONE]
      );
      if (late.rows[0].passed) {
        throw new HttpError(409, 'this request expired because its start time has passed');
      }
      // confirming takes the slot: pending requests that overlap it are declined automatically
      const taken = await client.query(
        `UPDATE appointments
         SET status = 'cancelled', cancel_reason = 'slot taken: another request was confirmed'
         WHERE professional_id = $1 AND id <> $2 AND status = 'requested'
           AND scheduled_date = $3 AND start_time < $5 AND end_time > $4`,
        [booking.professional_id, id, booking.date, booking.start, booking.end]
      );
      declined = taken.rowCount;
      await client.query("UPDATE appointments SET status = 'confirmed' WHERE id = $1", [id]);
    } else if (status === 'cancelled') {
      const reason =
        actor === 'resident'
          ? CANCEL_REASON.resident
          : booking.status === 'requested'
            ? CANCEL_REASON.professional_requested
            : CANCEL_REASON.professional_confirmed;
      await client.query(
        "UPDATE appointments SET status = 'cancelled', cancel_reason = $2 WHERE id = $1",
        [id, reason]
      );
    } else {
      await client.query("UPDATE appointments SET status = 'completed' WHERE id = $1", [id]);
    }

    await client.query('COMMIT');
    res.json({ ok: true, declined });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message });
    }
    if (replyForDbError(err, res)) return;
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  } finally {
    client.release();
  }
});

module.exports = router;
