import {
  collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, where, getDocs,
  arrayUnion, arrayRemove, deleteField, serverTimestamp,
} from 'firebase/firestore';
import { db } from './config';
import { todayKey, weekStart } from '../lib/week.js';

export const COL = { users: 'pts_users', groups: 'pts_groups', activities: 'pts_activities' };

// Writes are fire-and-forget: Firestore applies them to the local cache at once
// and syncs when online, so the UI never waits on the network.
const quiet = (p) => p.catch((err) => console.error('[50pts] write failed', err));

const profileOf = (user) => ({
  name: user.displayName || user.email?.split('@')[0] || 'Member',
  photoURL: user.photoURL || null,
});

// ---------- users ----------
export function upsertUser(user) {
  return quiet(setDoc(doc(db, COL.users, user.uid), {
    ...profileOf(user),
    email: user.email || null,
    lastSeen: serverTimestamp(),
  }, { merge: true }));
}

export function watchUser(uid, cb) {
  return onSnapshot(doc(db, COL.users, uid), (s) => cb(s.exists() ? s.data() : {}));
}

export function saveCustomTypes(uid, customTypes) {
  return quiet(setDoc(doc(db, COL.users, uid), { customTypes }, { merge: true }));
}

// ---------- groups ----------
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

export function createGroup({ name, target, penaltyPerPoint, currency, startWeek }, user) {
  const ref = doc(collection(db, COL.groups));
  const thisWeek = weekStart(todayKey());
  const start = startWeek || thisWeek;
  quiet(setDoc(ref, {
    name,
    target,
    penaltyPerPoint,
    currency,
    startWeek: start,
    inviteCode: makeCode(),
    createdBy: user.uid,
    createdAt: serverTimestamp(),
    memberIds: [user.uid],
    members: { [user.uid]: { ...profileOf(user), joinedWeek: start } },
  }));
  return ref.id;
}

export function watchMyGroups(uid, cb) {
  return onSnapshot(
    query(collection(db, COL.groups), where('memberIds', 'array-contains', uid)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
  );
}

export function watchGroup(id, cb, onError) {
  return onSnapshot(doc(db, COL.groups, id), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), onError);
}

export async function findGroupByCode(code) {
  const s = await getDocs(query(collection(db, COL.groups), where('inviteCode', '==', code.toUpperCase())));
  return s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() };
}

export function joinGroup(group, user) {
  const thisWeek = weekStart(todayKey());
  const joinedWeek = group.startWeek > thisWeek ? group.startWeek : thisWeek;
  return updateDoc(doc(db, COL.groups, group.id), {
    memberIds: arrayUnion(user.uid),
    [`members.${user.uid}`]: { ...profileOf(user), joinedWeek },
  });
}

export function leaveGroup(groupId, uid) {
  return quiet(updateDoc(doc(db, COL.groups, groupId), {
    memberIds: arrayRemove(uid),
    [`members.${uid}`]: deleteField(),
  }));
}

export function updateGroup(id, patch) {
  return quiet(updateDoc(doc(db, COL.groups, id), patch));
}

// ---------- activities ----------
// Logged once per person, counted in every group they're in.
export function saveActivity(activity, user, id = null) {
  const ref = id ? doc(db, COL.activities, id) : doc(collection(db, COL.activities));
  quiet(setDoc(ref, {
    ...activity,
    uid: user.uid,
    ...(id ? { updatedAt: serverTimestamp() } : { createdAt: serverTimestamp() }),
  }, { merge: true }));
  return ref.id;
}

export function deleteActivity(id) {
  return quiet(deleteDoc(doc(db, COL.activities, id)));
}

const byDateDesc = (a, b) => (b.date.localeCompare(a.date)) || ((b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

export function watchMyActivities(uid, cb) {
  return onSnapshot(
    query(collection(db, COL.activities), where('uid', '==', uid)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byDateDesc)),
  );
}

// Activities for up to 30 members (Firestore 'in' limit), from a date onwards.
export function watchActivitiesFor(uids, fromDate, cb) {
  if (!uids.length) { cb([]); return () => {}; }
  return onSnapshot(
    query(collection(db, COL.activities), where('uid', 'in', uids.slice(0, 30))),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((a) => a.date >= fromDate).sort(byDateDesc)),
  );
}
