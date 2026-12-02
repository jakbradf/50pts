import { useEffect, useState } from 'react';
import { watchMyActivities, watchMyGroups, watchGroup, watchActivitiesFor, watchUser } from '../firebase/data';

export function useMyActivities(uid) {
  const [state, setState] = useState({ list: [], loading: true });
  useEffect(() => watchMyActivities(uid, (list) => setState({ list, loading: false })), [uid]);
  return state;
}

export function useMyGroups(uid) {
  const [state, setState] = useState({ list: [], loading: true });
  useEffect(() => watchMyGroups(uid, (list) => setState({
    list: list.sort((a, b) => a.name.localeCompare(b.name)),
    loading: false,
  })), [uid]);
  return state;
}

export function useGroup(id) {
  const [state, setState] = useState({ group: null, loading: true, error: null });
  useEffect(() => watchGroup(
    id,
    (group) => setState({ group, loading: false, error: null }),
    (error) => setState({ group: null, loading: false, error }),
  ), [id]);
  return state;
}

export function useActivitiesFor(uids, fromDate) {
  const key = [...uids].sort().join(',');
  const [state, setState] = useState({ list: [], loading: true });
  useEffect(() => watchActivitiesFor(key ? key.split(',') : [], fromDate, (list) => setState({ list, loading: false })), [key, fromDate]);
  return state;
}

export function useUserDoc(uid) {
  const [data, setData] = useState({});
  useEffect(() => watchUser(uid, setData), [uid]);
  return data;
}
