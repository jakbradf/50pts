// Steps: nothing below 15,000; 15,000 = 5 pts, then +2.5 for each full 5,000 more.
export function stepsPoints(steps) {
  const n = Math.floor(Number(steps) || 0);
  if (n < 15000) return 0;
  return 5 + 2.5 * Math.floor((n - 15000) / 5000);
}

// Built-in activities. unit 'km' is entered as distance, 'h' as a duration, 'steps' as a count.
// dailyCap: max points per person per day. pointsFor + dailyTotal: points come from the
// day's total amount (steps logged twice in a day are added up first).
export const ACTIVITY_TYPES = [
  { key: 'running', name: 'Running / walking', unit: 'km', pointsPerUnit: 1, icon: '🏃' },
  { key: 'cycling', name: 'Cycling', unit: 'km', pointsPerUnit: 0.5, icon: '🚴' },
  { key: 'weights', name: 'Weight lifting', unit: 'h', pointsPerUnit: 7.5, icon: '🏋️', dailyCap: 7.5 },
  { key: 'elliptical', name: 'Elliptical', unit: 'h', pointsPerUnit: 10, icon: '⚙️' },
  { key: 'racket', name: 'Tennis / padel / badminton', unit: 'h', pointsPerUnit: 7.5, icon: '🎾' },
  { key: 'football', name: 'Football', unit: 'h', pointsPerUnit: 7.5, icon: '⚽' },
  { key: 'dancing', name: 'Dancing', unit: 'h', pointsPerUnit: 7.5, icon: '💃' },
  { key: 'swimming', name: 'Swimming', unit: 'h', pointsPerUnit: 10, icon: '🏊' },
  { key: 'rowing', name: 'Rowing', unit: 'h', pointsPerUnit: 10, icon: '🚣' },
  { key: 'circuit', name: 'Circuit training', unit: 'h', pointsPerUnit: 10, icon: '🤸' },
  { key: 'bjj', name: 'BJJ', unit: 'h', pointsPerUnit: 7.5, icon: '🥋', dailyCap: 10 },
  { key: 'skateboarding', name: 'Skateboarding', unit: 'h', pointsPerUnit: 7.5, icon: '🛹', dailyCap: 7.5 },
  { key: 'xcski', name: 'Cross-country skiing', unit: 'km', pointsPerUnit: 1, icon: '🎿' },
  // A full day on the slopes = 5 pts, max once per day.
  { key: 'alpine', name: 'Alpine skiing / snowboarding', unit: 'day', pointsPerUnit: 5, icon: '⛷️', dailyCap: 5, rateLabel: '5 / full day' },
  { key: 'steps', name: 'Steps', unit: 'steps', pointsFor: stepsPoints, dailyTotal: true, icon: '👟', rateLabel: '15k = 5, +2.5 / 5k' },
];

export function pointsForType(type, amount) {
  if (type?.pointsFor) return round2(type.pointsFor(amount));
  return calcPoints(amount, type?.pointsPerUnit);
}

export const CUSTOM_KEY = 'custom';

// Types that were merged into another. Activities already logged with these keys keep
// their stored name but count (and share daily caps) as the merged type.
export const MERGED_TYPES = {
  walking: 'running',
  padel: 'racket',
  tennis: 'racket',
  badminton: 'racket',
  snowboarding: 'alpine',
};

export function getActivityType(key) {
  const k = MERGED_TYPES[key] || key;
  return ACTIVITY_TYPES.find((t) => t.key === k) || null;
}

/*
 * Apply per-day rules. Returns copies with `counted` = points that count toward targets.
 * - dailyCap (weight lifting, skateboarding, BJJ, alpine): max pts per person per day; same-day
 *   sessions fill the cap in the order they were logged.
 * - dailyTotal (steps): points come from the day's total, so 10,000 + 10,000 steps on
 *   one day count as 20,000 (7.5 pts), not two days below 15,000.
 */
export function applyDailyCaps(activities) {
  const used = {};
  const order = [...activities].sort((a, b) =>
    a.date.localeCompare(b.date) || ((a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0)));
  const counted = new Map();
  for (const a of order) {
    const type = getActivityType(a.type);
    const cap = type?.dailyCap;
    const pts = Number(a.points) || 0;
    const k = `${a.uid}|${a.date}|${type?.key || a.type}`;
    if (type?.dailyTotal) {
      const before = used[k] || 0;
      used[k] = before + (Number(a.amount) || 0);
      counted.set(a, round2(type.pointsFor(used[k]) - type.pointsFor(before)));
      continue;
    }
    if (cap == null) { counted.set(a, pts); continue; }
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
  if (unit === 'day') return amount === 1 ? 'Full day' : `${round2(amount)} days`;
  if (unit === 'steps') return `${Math.round(amount).toLocaleString('nb-NO')} steps`;
  return unit === 'km' ? `${n} km` : `${n} ${unit || ''}`.trim();
}

// Up to two decimals (11.25 pts from 1.5 h football), no trailing zeros.
export function formatPoints(p) {
  return round2(p).toLocaleString('nb-NO', { maximumFractionDigits: 2 });
}
