// Dates are plain local-date strings 'YYYY-MM-DD'. Weeks run Monday to Sunday.
// Everything works on noon-local Date objects so DST changes never shift a day.

const pad = (n) => String(n).padStart(2, '0');

export function toKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function todayKey() {
  return toKey(new Date());
}

export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

// Monday of the week containing `key`.
export function weekStart(key) {
  const d = fromKey(key);
  const dow = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
  d.setDate(d.getDate() - dow);
  return toKey(d);
}

export function weekEnd(mondayKey) {
  return addDays(mondayKey, 6);
}

// ISO week number and ISO week-year (the year the week's Thursday falls in).
export function isoWeek(key) {
  const thursday = fromKey(addDays(weekStart(key), 3));
  const year = thursday.getFullYear();
  const jan4 = new Date(year, 0, 4, 12);
  const week1Monday = fromKey(weekStart(toKey(jan4)));
  const week = Math.round((thursday - week1Monday) / (7 * 864e5) - 3 / 7) + 1;
  return { year, week };
}

// All Mondays from startMonday to endMonday inclusive.
export function mondaysBetween(startMonday, endMonday) {
  const out = [];
  for (let m = startMonday; m <= endMonday; m = addDays(m, 7)) out.push(m);
  return out;
}

// Monday of ISO week 1 of `year`, and of the last ISO week of `year`.
export function firstMondayOfIsoYear(year) {
  return weekStart(toKey(new Date(year, 0, 4, 12)));
}
export function lastMondayOfIsoYear(year) {
  return addDays(firstMondayOfIsoYear(year + 1), -7);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function shortDate(key) {
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function dayLabel(key, today = todayKey()) {
  if (key === today) return 'Today';
  if (key === addDays(today, -1)) return 'Yesterday';
  const d = fromKey(key);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function weekRangeLabel(mondayKey) {
  return `${shortDate(mondayKey)} – ${shortDate(weekEnd(mondayKey))}`;
}

// Whole days left in the week including today (Sunday = 1).
export function daysLeftInWeek(today = todayKey()) {
  const dow = (fromKey(today).getDay() + 6) % 7;
  return 7 - dow;
}
