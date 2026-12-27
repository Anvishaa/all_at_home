// All booking limits live here, so changing a rule means changing one file.
// (client/src/bookingRules.js shows the same options in the form. Keep them in step.)

const TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';

const OPENS = 8 * 60;        // earliest start: 8:00 AM
const LAST_START = 20 * 60;  // latest start: 8:00 PM
const CLOSES = 22 * 60;      // a visit must end by 10:00 PM
const START_STEP = 30;       // start times are on the hour or half hour
const MIN_MINUTES = 30;      // shortest visit: 30 minutes
const MAX_MINUTES = 150;     // longest visit: 2 hours 30 minutes
const DURATION_STEP = 30;    // 30, 60, 90, 120, 150

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toHHMM(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// Takes the start time and the length in minutes, returns the end time (the resident never types it).
// Returns { error } if a rule is broken, otherwise { start, end }.
function computeTiming(startTime, durationMinutes) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    return { error: 'start time is not valid' };
  }
  const start = toMinutes(startTime);
  if (start % START_STEP !== 0 || start < OPENS || start > LAST_START) {
    return { error: 'start time must be between 8:00 AM and 8:00 PM, on the hour or half hour' };
  }
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < MIN_MINUTES ||
    durationMinutes > MAX_MINUTES ||
    durationMinutes % DURATION_STEP !== 0
  ) {
    return { error: 'a visit can be 30 minutes to 2 hours 30 minutes, in steps of 30 minutes' };
  }
  const end = start + durationMinutes;
  if (end > CLOSES) {
    return { error: 'the visit must end by 10:00 PM' };
  }
  return { start: toHHMM(start), end: toHHMM(end) };
}

module.exports = { TIMEZONE, computeTiming };
