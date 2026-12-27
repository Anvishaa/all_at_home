// Dates come from the server as plain text like "2026-12-27", and times as "13:00".
// These helpers only change how they look on screen.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function todayString() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// 1 -> "1st", 2 -> "2nd", 3 -> "3rd", 11 -> "11th", 22 -> "22nd"
function ordinal(n) {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th';
  return `${n}${suffix}`;
}

// "26th Jan" for this year, "26th Jan 2025" for any other year
function dayAndMonth(d) {
  const base = `${ordinal(d.getDate())} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === new Date().getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

// "26th Jan · Monday", with "Today" or "Tomorrow" in front when it applies
export function formatDate(str) {
  const d = parseDate(str);
  const today = parseDate(todayString());
  const diff = Math.round((d - today) / 86400000);
  const base = `${dayAndMonth(d)} · ${WEEKDAYS[d.getDay()]}`;

  if (diff === 0) return `Today · ${base}`;
  if (diff === 1) return `Tomorrow · ${base}`;
  return base;
}

// "1:00 PM"
export function formatTime(str) {
  const [h, m] = str.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${suffix}`;
}

// A moment in time (like when a request was made): "26th Jan, 3:40 PM"
export function formatDateTime(iso) {
  const d = new Date(iso);
  const time = formatTime(`${d.getHours()}:${d.getMinutes()}`);
  return `${dayAndMonth(d)}, ${time}`;
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// The server already sends bookings sorted by date, so neighbours with the
// same date can be grouped in one pass.
export function groupByDate(items) {
  const groups = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.date === item.date) {
      last.items.push(item);
    } else {
      groups.push({ date: item.date, items: [item] });
    }
  }
  return groups;
}
