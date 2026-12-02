import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useGroup, useActivitiesFor } from '../hooks/data';
import { TopBar, Avatar, Bar, Loading } from '../components/ui';
import ActivityRow from '../components/ActivityRow';
import { updateGroup, leaveGroup } from '../firebase/data';
import { groupStandings, weekResult, formatMoney } from '../lib/standings';
import { formatPoints, applyDailyCaps } from '../lib/activities';
import { todayKey, weekStart, addDays, isoWeek, weekRangeLabel, firstMondayOfIsoYear, daysLeftInWeek } from '../lib/week';

const TABS = [['week', 'Week'], ['history', 'History'], ['pot', 'Pot'], ['group', 'Group']];

function WeekTab({ group, standings, activities, uid }) {
  const current = standings.currentMonday;
  const earliest = group.startWeek || current;
  const [monday, setMonday] = useState(current);
  const isCurrent = monday === current;
  const { target, penaltyPerPoint } = standings;

  const rows = standings.members.map((m) => {
    const counts = monday >= (group.members?.[m.uid]?.joinedWeek || earliest);
    return { m, counts, ...weekResult(m.byWeek[monday] || 0, target, penaltyPerPoint) };
  }).sort((a, b) => b.points - a.points);

  const names = Object.fromEntries(standings.members.map((m) => [m.uid, m.name]));
  const weekActs = applyDailyCaps(activities).filter((a) => weekStart(a.date) === monday);
  const days = daysLeftInWeek();

  return (
    <div className="stack">
      <div className="week-nav">
        <button onClick={() => setMonday(addDays(monday, -7))} disabled={monday <= earliest} aria-label="Previous week">‹</button>
        <div style={{ textAlign: 'center' }}>
          <div className="h2">Week {isoWeek(monday).week}{isCurrent ? ' · now' : ''}</div>
          <div className="small muted">{weekRangeLabel(monday)}{isCurrent ? ` · ${days} day${days === 1 ? '' : 's'} left` : ''}</div>
        </div>
        <button onClick={() => setMonday(addDays(monday, 7))} disabled={isCurrent} aria-label="Next week">›</button>
      </div>

      <div className="card card-tight">
        {rows.map((r) => (
          <div key={r.m.uid} className="list-item" style={{ alignItems: 'flex-start' }}>
            <Avatar name={r.m.name} photoURL={r.m.photoURL} size={40} />
            <div className="list-main stack" style={{ gap: 8 }}>
              <div className="row-between">
                <span className="list-title">{r.m.name}{r.m.uid === uid ? ' (you)' : ''}</span>
                <span className="num" style={{ fontWeight: 800 }}>{formatPoints(r.points)}<span className="muted small"> / {target}</span></span>
              </div>
              <Bar value={r.points} target={target} />
              <div>
                {!r.counts ? <span className="tag tag-neutral">Not in the group yet</span>
                  : r.reached ? <span className="tag tag-good">Target reached</span>
                  : isCurrent ? <span className="tag tag-neutral">{formatPoints(r.shortfall)} pts to go · {formatMoney(r.penalty, group.currency)} at stake</span>
                  : <span className="tag tag-bad">{formatPoints(r.shortfall)} pts short · {formatMoney(r.penalty, group.currency)}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="eyebrow" style={{ marginTop: 4 }}>Activity this week</div>
      <div className="card card-tight">
        {weekActs.length === 0 ? <div className="empty">Nothing logged yet.</div>
          : weekActs.map((a) => <ActivityRow key={a.id} a={a} editable={a.uid === uid} who={names[a.uid]} />)}
      </div>
    </div>
  );
}

function HistoryTab({ group, standings }) {
  if (standings.historyWeeks.length === 0) {
    return <p className="empty card">No finished weeks yet. The first week is settled on Sunday night.</p>;
  }
  return (
    <div className="card card-tight grid-scroll">
      <table className="hist">
        <thead>
          <tr>
            <th>Week</th>
            {standings.members.map((m) => <th key={m.uid}>{m.name.split(' ')[0]}</th>)}
          </tr>
        </thead>
        <tbody>
          {standings.historyWeeks.map((monday) => (
            <tr key={monday}>
              <td><b>W{isoWeek(monday).week}</b> <span className="muted">{weekRangeLabel(monday).split(' – ')[0]}</span></td>
              {standings.members.map((m) => {
                const w = m.weeks.find((x) => x.monday === monday);
                if (!w) return <td key={m.uid} className="muted">–</td>;
                return (
                  <td key={m.uid} className={w.reached ? 'ok' : 'short'}>
                    {formatPoints(w.points)}
                    {!w.reached && <span className="pen">{formatMoney(w.penalty, group.currency)}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr>
            <td><b>Paid</b></td>
            {standings.members.map((m) => (
              <td key={m.uid} style={{ fontWeight: 800 }}>{formatMoney(m.totalPenalty, group.currency)}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function PotTab({ group, standings }) {
  const sorted = [...standings.members].sort((a, b) => b.netAtYearEnd - a.netAtYearEnd);
  return (
    <div className="stack">
      <div className="pot-hero">
        <div className="eyebrow" style={{ color: '#a8a39b' }}>Pot {standings.year}</div>
        <div className="amt num">{formatMoney(standings.pot, group.currency)}</div>
        <div className="small" style={{ color: '#d6d3ce' }}>
          Shared equally at year end: {formatMoney(standings.share, group.currency)} each
        </div>
      </div>
      <div className="card card-tight">
        {sorted.map((m) => (
          <div key={m.uid} className="list-item">
            <Avatar name={m.name} photoURL={m.photoURL} size={36} />
            <div className="list-main">
              <div className="list-title">{m.name}</div>
              <div className="list-sub">
                Paid {formatMoney(m.totalPenalty, group.currency)} · {m.weeksReached}/{m.weeks.length} weeks on target
              </div>
            </div>
            <div className={`list-right ${m.netAtYearEnd > 0 ? 'good' : m.netAtYearEnd < 0 ? 'bad' : ''}`}>
              {m.netAtYearEnd > 0 ? '+' : ''}{formatMoney(m.netAtYearEnd, group.currency)}
            </div>
          </div>
        ))}
      </div>
      <p className="hint">Net = your share of the pot minus what you've paid in. Only finished weeks count.</p>
    </div>
  );
}

function GroupTab({ group, uid }) {
  const navigate = useNavigate();
  const [target, setTarget] = useState(String(group.target ?? 50));
  const [penalty, setPenalty] = useState(String(group.penaltyPerPoint ?? 100));
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/join/${group.inviteCode}`;
  const t = parseFloat(target.replace(',', '.'));
  const p = parseFloat(penalty.replace(',', '.'));
  const dirty = t !== (group.target ?? 50) || p !== (group.penaltyPerPoint ?? 100);

  const share = async () => {
    const text = `Join "${group.name}" on 50PTS: ${link}`;
    if (navigator.share) {
      try { await navigator.share({ title: '50PTS', text, url: link }); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard?.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="stack">
      <section className="card stack">
        <div className="eyebrow">Invite</div>
        <div className="code-box num">{group.inviteCode}</div>
        <button className="btn btn-dark btn-full" onClick={share}>{copied ? 'Link copied' : 'Share invite link'}</button>
        <p className="hint" style={{ wordBreak: 'break-all' }}>{link}</p>
      </section>

      <section className="card stack">
        <div className="eyebrow">Rules</div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="field" style={{ flex: 1 }}>
            <span className="label">Points per week</span>
            <input className="input" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <span className="label">Penalty / point ({group.currency})</span>
            <input className="input" inputMode="decimal" value={penalty} onChange={(e) => setPenalty(e.target.value)} />
          </div>
        </div>
        {dirty && (
          <>
            <p className="hint">Changes apply to every week, including finished ones.</p>
            <button className="btn btn-primary btn-full" disabled={!(t > 0 && p >= 0)}
              onClick={() => updateGroup(group.id, { target: t, penaltyPerPoint: p })}>Save rules</button>
          </>
        )}
        <p className="hint">Started week {isoWeek(group.startWeek).week} ({weekRangeLabel(group.startWeek)}).</p>
      </section>

      <div className="danger-zone">
        <button className="btn btn-danger btn-full" onClick={() => {
          if (window.confirm(`Leave ${group.name}? Your activities stay, but you'll drop out of this group's standings.`)) {
            leaveGroup(group.id, uid);
            navigate('/', { replace: true });
          }
        }}>Leave group</button>
      </div>
    </div>
  );
}

export default function Group() {
  const { id } = useParams();
  const { user } = useAuth();
  const [tab, setTab] = useState('week');
  const { group, loading, error } = useGroup(id);
  const year = isoWeek(todayKey()).year;
  const from = group ? [group.startWeek || '', firstMondayOfIsoYear(year)].sort()[0] || firstMondayOfIsoYear(year) : '';
  const { list: activities } = useActivitiesFor(group?.memberIds || [], from);

  if (loading) return <><TopBar back="/" title="" /><Loading /></>;
  if (error || !group) return <><TopBar back="/" title="Group" /><p className="empty">Group not found.</p></>;
  if (!group.memberIds.includes(user.uid)) {
    return <><TopBar back="/" title={group.name} /><p className="empty">You're not in this group. Ask for an invite link.</p></>;
  }

  const standings = groupStandings(group, activities, { year });

  return (
    <>
      <TopBar back="/" title={group.name} />
      <main className="page">
        <div className="tabs">
          {TABS.map(([k, l]) => (
            <button key={k} className={`tab${tab === k ? ' active' : ''}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        {tab === 'week' && <WeekTab group={group} standings={standings} activities={activities} uid={user.uid} />}
        {tab === 'history' && <HistoryTab group={group} standings={standings} />}
        {tab === 'pot' && <PotTab group={group} standings={standings} />}
        {tab === 'group' && <GroupTab group={group} uid={user.uid} />}
      </main>
    </>
  );
}
