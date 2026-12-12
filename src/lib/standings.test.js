import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, isoWeek, addDays, daysLeftInWeek, firstMondayOfIsoYear } from './week.js';
import { calcPoints, formatAmount, ACTIVITY_TYPES, getActivityType, stepsPoints, applyDailyCaps } from './activities.js';
import { groupStandings } from './standings.js';

test('weeks run Monday to Sunday', () => {
  assert.equal(weekStart('2026-12-02'), '2026-11-30'); // Wed -> Mon
  assert.equal(weekStart('2026-12-06'), '2026-11-30'); // Sun -> Mon
  assert.equal(weekStart('2026-11-30'), '2026-11-30');
  assert.equal(daysLeftInWeek('2026-12-06'), 1);
  assert.equal(daysLeftInWeek('2026-11-30'), 7);
});

test('ISO weeks, including across New Year and DST', () => {
  assert.deepEqual(isoWeek('2026-12-02'), { year: 2026, week: 49 });
  assert.deepEqual(isoWeek('2027-01-01'), { year: 2026, week: 53 });
  assert.deepEqual(isoWeek('2026-03-30'), { year: 2026, week: 14 });
  assert.equal(firstMondayOfIsoYear(2027), '2027-01-04');
  assert.equal(addDays('2026-03-28', 2), '2026-03-30'); // over DST switch
});

test('points per activity match the rules', () => {
  const pts = Object.fromEntries(ACTIVITY_TYPES.map((t) => [t.key, t.pointsPerUnit]));
  assert.equal(calcPoints(10, pts.running), 10);
  assert.equal(calcPoints(15, pts.xcski), 15);
  assert.equal(calcPoints(20, pts.cycling), 10);
  assert.equal(calcPoints(1, pts.weights), 7.5);
  assert.equal(calcPoints(1.5, pts.racket), 11.25);
  assert.equal(calcPoints(0.75, pts.swimming), 7.5);
  assert.equal(formatAmount(1.5, 'h'), '1 h 30 min');
  assert.equal(formatAmount(0.75, 'h'), '45 min');
});

test('penalties: 100 per missing point in completed weeks, current week not charged', () => {
  const group = {
    target: 50, penaltyPerPoint: 100, startWeek: '2026-11-16',
    memberIds: ['j', 'm'],
    members: { j: { name: 'Jakob', joinedWeek: '2026-11-16' }, m: { name: 'Magnus', joinedWeek: '2026-11-23' } },
  };
  const acts = [
    { uid: 'j', date: '2026-11-17', points: 30 },   // wk 47: 30 -> short 20 -> 2000
    { uid: 'j', date: '2026-11-22', points: 25 },   // wk 47 now 55 -> 0
    { uid: 'j', date: '2026-11-24', points: 47.5 }, // wk 48: short 2.5 -> 250
    { uid: 'm', date: '2026-11-16', points: 10 },   // before Magnus joined: ignored for penalty
    { uid: 'm', date: '2026-11-29', points: 50 },   // wk 48: reached (Sunday)
    { uid: 'm', date: '2026-12-01', points: 12 },   // current week: live only
  ];
  const s = groupStandings(group, acts, { today: '2026-12-02' });
  const j = s.members.find((x) => x.uid === 'j');
  const m = s.members.find((x) => x.uid === 'm');
  assert.deepEqual(j.weeks.map((w) => [w.monday, w.points, w.penalty]), [['2026-11-16', 55, 0], ['2026-11-23', 47.5, 250]]);
  assert.equal(j.totalPenalty, 250);
  assert.deepEqual(m.weeks.map((w) => w.monday), ['2026-11-23']);
  assert.equal(m.totalPenalty, 0);
  assert.equal(m.current.points, 12);
  assert.equal(m.current.shortfall, 38);
  assert.equal(s.pot, 250);
  assert.equal(s.share, 125);
  assert.equal(groupStandings({ ...group }, [...acts, { uid: 'm', date: '2026-11-25', points: -49 }], { today: '2026-12-02' }).share, 2575);
  assert.equal(j.netAtYearEnd, -125);
  assert.equal(m.netAtYearEnd, 125);
  assert.deepEqual(s.historyWeeks, ['2026-11-23', '2026-11-16']);
});

test('a brand-new group charges nothing', () => {
  const group = { memberIds: ['j'], members: { j: { joinedWeek: '2026-11-30' } }, startWeek: '2026-11-30' };
  const s = groupStandings(group, [], { today: '2026-12-02' });
  assert.equal(s.pot, 0);
  assert.equal(s.members[0].weeks.length, 0);
  assert.equal(s.members[0].current.shortfall, 50);
});

test('quarter points are charged exactly', () => {
  const group = { target: 50, penaltyPerPoint: 100, startWeek: '2026-11-23', memberIds: ['j'], members: { j: { joinedWeek: '2026-11-23' } } };
  const acts = [
    { uid: 'j', date: '2026-11-24', points: 10 },
    { uid: 'j', date: '2026-11-26', points: 11.25 }, // 1.5 h football
    { uid: 'j', date: '2026-11-29', points: 22 },
  ];
  const s = groupStandings(group, acts, { today: '2026-12-02' });
  assert.equal(s.members[0].weeks[0].shortfall, 6.75);
  assert.equal(s.pot, 675);
});

test('weight lifting counts max 7.5 pts per person per day', () => {
  const group = { target: 50, penaltyPerPoint: 100, startWeek: '2026-11-23', memberIds: ['j'], members: { j: { joinedWeek: '2026-11-23' } } };
  const acts = [
    { uid: 'j', date: '2026-11-24', type: 'weights', points: 15, createdAt: { seconds: 1 } }, // 2 h -> 7.5
    { uid: 'j', date: '2026-11-24', type: 'weights', points: 7.5, createdAt: { seconds: 2 } }, // same day -> 0
    { uid: 'j', date: '2026-11-25', type: 'weights', points: 3.75, createdAt: { seconds: 3 } }, // 30 min -> 3.75
    { uid: 'j', date: '2026-11-24', type: 'running', points: 10, createdAt: { seconds: 4 } }, // not capped
  ];
  const s = groupStandings(group, acts, { today: '2026-12-02' });
  assert.equal(s.members[0].weeks[0].points, 21.25);
  assert.equal(s.members[0].weeks[0].penalty, 2875);
});

test('steps: 0 below 15k, 15k = 5, +2.5 per full 5k, summed per day', () => {
  assert.equal(stepsPoints(14999), 0);
  assert.equal(stepsPoints(15000), 5);
  assert.equal(stepsPoints(19999), 5);
  assert.equal(stepsPoints(20000), 7.5);
  assert.equal(stepsPoints(29999), 10);
  assert.equal(stepsPoints(31000), 12.5);
  const acts = applyDailyCaps([
    { uid: 'j', date: '2026-12-03', type: 'steps', amount: 10000, points: 0, createdAt: { seconds: 1 } },
    { uid: 'j', date: '2026-12-03', type: 'steps', amount: 10000, points: 0, createdAt: { seconds: 2 } },
    { uid: 'j', date: '2026-12-04', type: 'steps', amount: 12000, points: 0, createdAt: { seconds: 3 } },
  ]);
  assert.deepEqual(acts.map((a) => a.counted), [0, 7.5, 0]);
});

test('skateboarding caps at 7.5 per day, BJJ at 10', () => {
  const acts = applyDailyCaps([
    { uid: 'j', date: '2026-12-03', type: 'skateboarding', points: 15, createdAt: { seconds: 1 } },
    { uid: 'j', date: '2026-12-03', type: 'bjj', points: 15, createdAt: { seconds: 2 } },
    { uid: 'j', date: '2026-12-03', type: 'weights', points: 7.5, createdAt: { seconds: 3 } },
  ]);
  assert.deepEqual(acts.map((a) => a.counted), [7.5, 10, 7.5]);
});

test('merged types: old walking/padel/tennis/badminton/snowboarding entries count as the merged type', () => {
  assert.equal(getActivityType('walking').key, 'running');
  for (const k of ['padel', 'tennis', 'badminton']) assert.equal(getActivityType(k).key, 'racket');
  assert.equal(getActivityType('snowboarding').key, 'alpine');
  assert.equal(getActivityType('nope'), null);
});

test('alpine skiing / snowboarding: 5 pts per full day, max once per day (old snowboarding entries included)', () => {
  const acts = applyDailyCaps([
    { uid: 'j', date: '2026-12-05', type: 'alpine', amount: 1, points: 5, createdAt: { seconds: 1 } },
    { uid: 'j', date: '2026-12-05', type: 'snowboarding', amount: 1, points: 5, createdAt: { seconds: 2 } },
    { uid: 'j', date: '2026-12-06', type: 'snowboarding', amount: 1, points: 5, createdAt: { seconds: 3 } },
  ]);
  assert.deepEqual(acts.map((a) => a.counted), [5, 0, 5]);
  assert.equal(formatAmount(1, 'day'), 'Full day');
});
