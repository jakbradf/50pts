import { useAuth } from '../context/AuthContext';
import { useMyActivities } from '../hooks/data';
import { TopBar, Loading } from '../components/ui';
import ActivityRow from '../components/ActivityRow';
import { weekStart, isoWeek, weekRangeLabel } from '../lib/week';
import { formatPoints, applyDailyCaps } from '../lib/activities';

export default function Activities() {
  const { user } = useAuth();
  const { list, loading } = useMyActivities(user.uid);

  const weeks = [];
  for (const a of applyDailyCaps(list)) {
    const m = weekStart(a.date);
    let w = weeks.find((x) => x.monday === m);
    if (!w) { w = { monday: m, items: [], points: 0 }; weeks.push(w); }
    w.items.push(a);
    w.points += a.counted;
  }

  return (
    <>
      <TopBar back="/" title="My activities" />
      <main className="page">
        {loading ? <Loading /> : weeks.length === 0 ? <p className="empty">Nothing logged yet.</p> : weeks.map((w) => (
          <section key={w.monday} className="stack">
            <div className="row-between">
              <span className="eyebrow">Week {isoWeek(w.monday).week} · {weekRangeLabel(w.monday)}</span>
              <span className={`small num ${w.points >= 50 ? 'good' : ''}`} style={{ fontWeight: 800 }}>{formatPoints(w.points)} pts</span>
            </div>
            <div className="card card-tight">
              {w.items.map((a) => <ActivityRow key={a.id} a={a} />)}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
