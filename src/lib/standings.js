import { weekStart, mondaysBetween, isoWeek, firstMondayOfIsoYear, lastMondayOfIsoYear, todayKey, addDays } from './week.js';
import { round2, applyDailyCaps } from './activities.js';

// { uid: { mondayKey: points } }
export function pointsByUserWeek(activities) {
  const out = {};
  for (const a of applyDailyCaps(activities)) {
    const m = weekStart(a.date);
    out[a.uid] ??= {};
    out[a.uid][m] = round2((out[a.uid][m] || 0) + a.counted);
  }
  return out;
}

export function weekResult(points, target, penaltyPerPoint) {
  // Keep two decimals: 1.5 h of football is 11.25 pts, so 6.75 short must cost 675, not 680.
  const shortfall = Math.max(0, round2(target - points));
  return {
    points: round2(points),
    shortfall,
    reached: shortfall === 0,
    penalty: Math.round(shortfall * penaltyPerPoint),
  };
}

/*
 * Standings for one group in one ISO year.
 *
 * Every member owes `penaltyPerPoint` for each point short of `target` in every
 * completed week. A week counts from the later of the group's start week and the
 * member's join week. The current week is shown live but not charged until it
 * ends. The pot is the sum of all penalties and is shared equally at year end.
 */
export function groupStandings(group, activities, { year, today = todayKey() } = {}) {
  const target = group.target ?? 50;
  const penaltyPerPoint = group.penaltyPerPoint ?? 100;
  const currentMonday = weekStart(today);
  const y = year ?? isoWeek(today).year;

  const yearFirst = firstMondayOfIsoYear(y);
  const yearLast = lastMondayOfIsoYear(y);
  const lastCompleted = addDays(currentMonday, -7);
  const chargeUntil = lastCompleted < yearLast ? lastCompleted : yearLast;

  const byUser = pointsByUserWeek(activities);
  const memberIds = group.memberIds || [];

  const members = memberIds.map((uid) => {
    const info = group.members?.[uid] || {};
    const start = [group.startWeek || yearFirst, info.joinedWeek || yearFirst, yearFirst].sort().pop();
    const weeks = start <= chargeUntil
      ? mondaysBetween(start, chargeUntil).map((monday) => ({
        monday,
        ...weekResult(byUser[uid]?.[monday] || 0, target, penaltyPerPoint),
      }))
      : [];
    const current = currentMonday >= yearFirst && currentMonday <= yearLast
      ? weekResult(byUser[uid]?.[currentMonday] || 0, target, penaltyPerPoint)
      : null;

    return {
      uid,
      name: info.name || 'Member',
      photoURL: info.photoURL || null,
      current,
      weeks,
      weeksReached: weeks.filter((w) => w.reached).length,
      totalPenalty: weeks.reduce((s, w) => s + w.penalty, 0),
      byWeek: byUser[uid] || {},
    };
  });

  const pot = members.reduce((s, m) => s + m.totalPenalty, 0);
  const share = members.length ? round2(pot / members.length) : 0;

  return {
    year: y,
    target,
    penaltyPerPoint,
    currentMonday,
    members: members.map((m) => ({ ...m, netAtYearEnd: round2(share - m.totalPenalty) })),
    pot,
    share,
    // Weeks shown in the history grid, newest first
    historyWeeks: chargeUntil >= yearFirst
      ? mondaysBetween([group.startWeek || yearFirst, yearFirst].sort().pop(), chargeUntil).reverse()
      : [],
  };
}

// Whole amounts without decimals; anything else (a pot split unevenly) with two.
export function formatMoney(amount, currency = 'kr') {
  const r = round2(amount);
  const n = Number.isInteger(r)
    ? r.toLocaleString('nb-NO')
    : r.toLocaleString('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return ['€', '$', '£'].includes(currency) ? `${currency}${n}` : `${n} ${currency}`;
}
