// Built-in activities. unit 'km' is entered as distance, 'h' as a duration.
export const ACTIVITY_TYPES = [
  { key: 'running', name: 'Running', unit: 'km', pointsPerUnit: 1, icon: '🏃' },
  { key: 'walking', name: 'Walking', unit: 'km', pointsPerUnit: 1, icon: '🚶' },
  { key: 'cycling', name: 'Cycling', unit: 'km', pointsPerUnit: 0.5, icon: '🚴' },
  { key: 'weights', name: 'Weight lifting', unit: 'h', pointsPerUnit: 7.5, icon: '🏋️', dailyCap: 7.5 },
  { key: 'elliptical', name: 'Elliptical', unit: 'h', pointsPerUnit: 7.5, icon: '⚙️' },
  { key: 'padel', name: 'Padel', unit: 'h', pointsPerUnit: 7.5, icon: '🎾' },
  { key: 'tennis', name: 'Tennis', unit: 'h', pointsPerUnit: 7.5, icon: '🎾' },
  { key: 'badminton', name: 'Badminton', unit: 'h', pointsPerUnit: 7.5, icon: '🏸' },
  { key: 'football', name: 'Football', unit: 'h', pointsPerUnit: 7.5, icon: '⚽' },
  { key: 'swimming', name: 'Swimming', unit: 'h', pointsPerUnit: 10, icon: '🏊' },
];

export const CUSTOM_KEY = 'custom';

export function getActivityType(key) {
  return ACTIVITY_TYPES.find((t) => t.key === key) || null;
}

/*
 * Apply per-day caps (weight lifting: max 7.5 pts per person per day).
 * Returns copies with `counted` = points that count toward targets. Sessions on the
 * same day fill the cap in the order they were logged.
 */
export function applyDailyCaps(activities) {
  const used = {};
  const order = [...activities].sort((a, b) =>
    a.date.localeCompare(b.date) || ((a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0)));
  const counted = new Map();
  for (const a of order) {
    const cap = getActivityType(a.type)?.dailyCap;
    const pts = Number(a.points) || 0;
    if (cap == null) { counted.set(a, pts); continue; }
    const k = `${a.uid}|${a.date}|${a.type}`;
    const left = Math.max(0, cap - (used[k] || 0));
    const c = Math.min(pts, left);
    used[k] = (used[k] || 0) + c;
    counted.set(a, round2(c));
  }
  return activities.map((a) => ({ ...a, counted: counted.get(a) }));
}

export function sumCounted(activities) {
  return round2(applyDailyCaps(activities).reduce((s, a) => s + a.counted, 0));
}

export function round1(x) {
  return Math.round(x * 10) / 10;
}

export function round2(x) {
  return Math.round(x * 100) / 100;
}

export function calcPoints(amount, pointsPerUnit) {
  const a = Number(amount);
  const p = Number(pointsPerUnit);
  if (!(a > 0) || !(p >= 0)) return 0;
  return round2(a * p);
}

export function unitLabel(unit, amount) {
  if (unit === 'km') return 'km';
  if (unit === 'h') return amount === 1 ? 'hour' : 'hours';
  return unit || '';
}

// "1 h 30 min", "45 min", "12.5 km", "20 laps"
export function formatAmount(amount, unit) {
  if (unit === 'h') {
    const totalMin = Math.round(amount * 60);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h && m) return `${h} h ${m} min`;
    if (h) return `${h} h`;
    return `${m} min`;
  }
  const n = round2(amount).toLocaleString('nb-NO');
  return unit === 'km' ? `${n} km` : `${n} ${unit || ''}`.trim();
}

// Up to two decimals (11.25 pts from 1.5 h football), no trailing zeros.
export function formatPoints(p) {
  return round2(p).toLocaleString('nb-NO', { maximumFractionDigits: 2 });
}
