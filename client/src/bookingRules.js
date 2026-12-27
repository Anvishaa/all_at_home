// Options shown in the booking form. The server checks the same rules again,
// so keep these in step with server/utils/bookingRules.js.

const OPENS = 8 * 60;        // earliest start: 8:00 AM
const LAST_START = 20 * 60;  // latest start: 8:00 PM
export const CLOSES = 22 * 60; // a visit must end by 10:00 PM
const START_STEP = 30;
const MIN_MINUTES = 30;
const MAX_MINUTES = 150; // 2 hours 30 minutes
const DURATION_STEP = 30;

function pad(n) {
  return String(n).padStart(2, '0');
}

export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function toHHMM(minutes) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

// ['08:00', '08:30', ... '20:00']
export const START_TIMES = [];
for (let m = OPENS; m <= LAST_START; m += START_STEP) START_TIMES.push(toHHMM(m));

// Visit lengths (in minutes) that still end before closing time, for a given start:
// 30, 60, 90, 120, 150
export function durationsFor(startTime) {
  const start = toMinutes(startTime);
  const options = [];
  for (let d = MIN_MINUTES; d <= MAX_MINUTES; d += DURATION_STEP) {
    if (start + d <= CLOSES) options.push(d);
  }
  return options;
}

// 30 -> "30 min", 60 -> "1 hour", 90 -> "1 hour 30 min", 150 -> "2 hours 30 min"
export function durationLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hourPart = h === 0 ? '' : h === 1 ? '1 hour' : `${h} hours`;
  const minutePart = m === 0 ? '' : `${m} min`;
  return [hourPart, minutePart].filter(Boolean).join(' ');
}
