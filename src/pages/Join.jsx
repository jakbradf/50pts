import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TopBar, Avatar } from '../components/ui';
import { findGroupByCode, joinGroup } from '../firebase/data';
import { formatMoney } from '../lib/standings';

export default function Join() {
  const { code: urlCode } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState(urlCode || '');
  const [group, setGroup] = useState(null);
  const [status, setStatus] = useState(urlCode ? 'looking' : 'idle');

  const look = async (c) => {
    setStatus('looking');
    try {
      const g = await findGroupByCode(c.trim());
      setGroup(g);
      setStatus(g ? 'found' : 'notfound');
      if (g?.memberIds.includes(user.uid)) navigate(`/g/${g.id}`, { replace: true });
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (urlCode) look(urlCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlCode]);

  const join = async () => {
    setStatus('joining');
    try {
      await joinGroup(group, user);
      navigate(`/g/${group.id}`, { replace: true });
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  return (
    <>
      <TopBar back="/" title="Join a group" />
      <main className="page">
        {(!urlCode || status === 'notfound') && (
          <div className="stack">
            <div className="field">
              <span className="label">Invite code</span>
              <input className="input code-box" style={{ border: 'none' }} value={code} maxLength={6} placeholder="ABC123"
                onChange={(e) => setCode(e.target.value.toUpperCase())} autoFocus />
            </div>
            <button className="btn btn-dark btn-full" disabled={code.trim().length < 6 || status === 'looking'} onClick={() => look(code)}>
              {status === 'looking' ? 'Looking…' : 'Find group'}
            </button>
          </div>
        )}
        {status === 'looking' && urlCode && <p className="empty">Looking up invite…</p>}
        {status === 'notfound' && <p className="error">No group with that code.</p>}
        {status === 'error' && <p className="error">Something went wrong. Check your connection and try again.</p>}
        {group && (status === 'found' || status === 'joining') && (
          <section className="card stack">
            <div className="eyebrow">You're invited to</div>
            <div className="h1">{group.name}</div>
            <p className="small muted">
              {group.target ?? 50} points a week · {formatMoney(group.penaltyPerPoint ?? 100, group.currency)} per missing point
            </p>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              {group.memberIds.map((uid) => (
                <span key={uid} className="row tag tag-neutral" style={{ gap: 6, padding: '4px 10px 4px 4px' }}>
                  <Avatar name={group.members?.[uid]?.name} photoURL={group.members?.[uid]?.photoURL} size={22} />
                  {group.members?.[uid]?.name}
                </span>
              ))}
            </div>
            <button className="btn btn-primary btn-full" onClick={join} disabled={status === 'joining'}>
              {status === 'joining' ? 'Joining…' : 'Join group'}
            </button>
            <p className="hint">Your weeks count from the current week.</p>
          </section>
        )}
      </main>
    </>
  );
}
