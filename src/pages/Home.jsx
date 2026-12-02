import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMyActivities, useMyGroups } from '../hooks/data';
import { TopBar, Avatar, ProgressRing, Bar } from '../components/ui';
import ActivityRow from '../components/ActivityRow';
import { signOut } from '../firebase/auth';
import { todayKey, weekStart, isoWeek, weekRangeLabel, daysLeftInWeek } from '../lib/week';
import { formatPoints, round2 } from '../lib/activities';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { list: activities, loading } = useMyActivities(user.uid);
  const { list: groups } = useMyGroups(user.uid);

  const today = todayKey();
  const monday = weekStart(today);
  const thisWeek = activities.filter((a) => weekStart(a.date) === monday);
  const points = round2(thisWeek.reduce((s, a) => s + (Number(a.points) || 0), 0));
  const target = groups.length ? Math.max(...groups.map((g) => g.target ?? 50)) : 50;
  const toGo = Math.max(0, round2(target - points));
  const days = daysLeftInWeek(today);

  const confirmSignOut = () => {
    if (window.confirm(`Signed in as ${user.email}. Sign out?`)) signOut();
  };

  return (
    <>
      <TopBar right={
        <button onClick={confirmSignOut} style={{ background: 'none', border: 'none' }} aria-label="Account">
          <Avatar name={user.displayName} photoURL={user.photoURL} size={32} />
        </button>
      } />
      <main className="page">
        <section className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, paddingTop: 20 }}>
          <div style={{ textAlign: 'center' }}>
            <div className="eyebrow">Week {isoWeek(today).week} · {weekRangeLabel(monday)}</div>
          </div>
          <ProgressRing value={points} target={target} />
          <div style={{ textAlign: 'center' }}>
            {toGo === 0 ? (
              <div className="h2 good">Target reached 💪</div>
            ) : (
              <>
                <div className="h2">{formatPoints(toGo)} pts to go</div>
                <div className="small muted">{days === 1 ? 'Last day of the week' : `${days} days left incl. today`}</div>
              </>
            )}
          </div>
        </section>

        <section className="stack">
          <div className="row-between">
            <h2 className="h2">Groups</h2>
            <div className="row" style={{ gap: 14 }}>
              <Link to="/join" className="link-btn">Join</Link>
              <Link to="/groups/new" className="link-btn">+ New</Link>
            </div>
          </div>
          {groups.length === 0 ? (
            <div className="card empty">
              You're not in a group yet.<br />Create one and invite your training buddies.
              <div style={{ marginTop: 14 }}>
                <button className="btn btn-dark btn-sm" onClick={() => navigate('/groups/new')}>Create a group</button>
              </div>
            </div>
          ) : (
            <div className="card card-tight">
              {groups.map((g) => (
                <Link key={g.id} to={`/g/${g.id}`} className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                  <div className="row-between">
                    <span className="list-title">{g.name}</span>
                    <span className="small muted">{g.memberIds.length} member{g.memberIds.length === 1 ? '' : 's'} ›</span>
                  </div>
                  <Bar value={points} target={g.target ?? 50} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="stack">
          <div className="row-between">
            <h2 className="h2">Recent</h2>
            {activities.length > 0 && <Link to="/activities" className="link-btn">See all</Link>}
          </div>
          <div className="card card-tight">
            {loading ? <div className="empty">Loading…</div>
              : activities.length === 0 ? <div className="empty">No activities yet. Log your first one below.</div>
              : activities.slice(0, 6).map((a) => <ActivityRow key={a.id} a={a} />)}
          </div>
        </section>
      </main>
      <button className="btn btn-primary fab" onClick={() => navigate('/log')}>+ Log activity</button>
    </>
  );
}
