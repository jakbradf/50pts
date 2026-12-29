import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMyActivities, useUserDoc } from '../hooks/data';
import { TopBar, Loading } from '../components/ui';
import { saveActivity, deleteActivity, saveCustomTypes } from '../firebase/data';
import { ACTIVITY_TYPES, CUSTOM_KEY, getActivityType, calcPoints, pointsForType, formatPoints, round2 } from '../lib/activities';
import { todayKey, addDays, dayLabel } from '../lib/week';

const num = (v) => {
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

function initialState(existing) {
  if (!existing) {
    return { date: todayKey(), typeKey: null, km: '', hours: '', minutes: '', note: '',
      cName: '', cMetric: '', cAmount: '', cPpu: '', saveCustom: true };
  }
  const isHours = existing.unit === 'h';
  const totalMin = Math.round(existing.amount * 60);
  const builtIn = getActivityType(existing.type);
  return {
    date: existing.date,
    typeKey: builtIn ? builtIn.key : existing.type?.startsWith('c_') ? existing.type : CUSTOM_KEY,
    km: existing.unit === 'km' ? String(existing.amount) : '',
    hours: isHours ? String(Math.floor(totalMin / 60)) : '',
    minutes: isHours ? String(totalMin % 60) : '',
    note: existing.note || '',
    cName: existing.name || '',
    cMetric: existing.unit || '',
    cAmount: String(existing.amount),
    cPpu: String(existing.pointsPerUnit),
    saveCustom: false,
  };
}

function LogForm({ existing, customTypes, user, myActivities }) {
  const navigate = useNavigate();
  const [f, setF] = useState(() => initialState(existing));
  const set = (patch) => setF((s) => ({ ...s, ...patch }));

  // Saved custom types behave like built-ins (amount entered in their own metric).
  const savedCustom = customTypes.map((c) => ({ ...c, icon: '✨', custom: true }));
  const allTypes = [...ACTIVITY_TYPES, ...savedCustom];
  const type = allTypes.find((t) => t.key === f.typeKey) || null;
  const isNewCustom = f.typeKey === CUSTOM_KEY;

  let amount = 0, unit = '', ppu = 0, name = '';
  if (isNewCustom) {
    amount = num(f.cAmount); unit = f.cMetric.trim(); ppu = num(f.cPpu); name = f.cName.trim();
  } else if (type) {
    unit = type.unit; ppu = type.pointsPerUnit; name = type.name;
    amount = type.unit === 'h' ? num(f.hours) + num(f.minutes) / 60 : type.unit === 'km' ? num(f.km) : num(f.cAmount);
    if (type.unit === 'steps') amount = Math.floor(amount);
    if (type.unit === 'day') amount = 1;
  }
  // Steps add up per day: show what this entry adds on top of what's already logged that day.
  const sameDayAmount = type?.dailyTotal
    ? myActivities.filter((a) => a.type === type.key && a.date === f.date && a.id !== existing?.id)
      .reduce((s, a) => s + (Number(a.amount) || 0), 0)
    : 0;
  const points = isNewCustom ? calcPoints(amount, ppu) : pointsForType(type, amount);
  const addsPoints = type?.dailyTotal
    ? round2(type.pointsFor(sameDayAmount + amount) - type.pointsFor(sameDayAmount))
    : points;
  const valid = amount > 0 && (type?.pointsFor || ppu >= 0) && (!isNewCustom || (name && unit && f.cPpu !== ''));

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(todayKey(), -i)), []);

  const save = () => {
    if (!valid) return;
    let typeKey = f.typeKey;
    if (isNewCustom && f.saveCustom) {
      typeKey = `c_${crypto.randomUUID().slice(0, 8)}`;
      saveCustomTypes(user.uid, [...customTypes, { key: typeKey, name, unit, pointsPerUnit: ppu }]);
    }
    saveActivity({
      date: f.date, type: typeKey, name, unit, amount: round2(amount), pointsPerUnit: ppu ?? null, points, note: f.note.trim(),
    }, user, existing?.id);
    navigate(-1);
  };

  const remove = () => {
    if (window.confirm('Delete this activity?')) {
      deleteActivity(existing.id);
      navigate(-1);
    }
  };

  return (
    <main className="page">
      <section className="stack">
        <div className="row-between">
          <span className="label">When</span>
          {/* Chip with an invisible native date input on top: tapping it opens the calendar.
              Shows the picked date once one outside the last 7 days is chosen. */}
          <label className={`chip chip-date${days.includes(f.date) ? '' : ' active'}`}>
            📅 {days.includes(f.date) ? 'Pick a date' : dayLabel(f.date)}
            <input type="date" value={f.date} max={todayKey()} aria-label="Pick a date"
              onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* opens natively on tap */ } }}
              onChange={(e) => e.target.value && set({ date: e.target.value })} />
          </label>
        </div>
        <div className="chips">
          {days.map((d) => (
            <button key={d} className={`chip${f.date === d ? ' active' : ''}`} onClick={() => set({ date: d })}>{dayLabel(d)}</button>
          ))}
        </div>
      </section>

      <section className="stack">
        <span className="label">Activity</span>
        <div className="type-grid">
          {allTypes.map((t) => (
            <button key={t.key} className={`type-btn${f.typeKey === t.key ? ' active' : ''}`} onClick={() => set({ typeKey: t.key })}>
              <span className="ico">{t.icon}</span>
              <span className="nm">{t.name}</span>
              <span className="rt">{t.rateLabel || `${formatPoints(t.pointsPerUnit)} / ${t.unit}`}{t.dailyCap != null && t.unit !== 'day' ? `, max ${formatPoints(t.dailyCap)}/day` : ''}</span>
            </button>
          ))}
          <button className={`type-btn${isNewCustom ? ' active' : ''}`} onClick={() => set({ typeKey: CUSTOM_KEY })}>
            <span className="ico">＋</span>
            <span className="nm">Custom</span>
            <span className="rt">your own</span>
          </button>
        </div>
      </section>

      {type?.unit === 'km' && (
        <div className="field">
          <span className="label">Distance</span>
          <div className="input-suffix">
            <input className="input input-big" inputMode="decimal" placeholder="0" value={f.km} onChange={(e) => set({ km: e.target.value })} autoFocus />
            <span>km</span>
          </div>
        </div>
      )}

      {type?.unit === 'h' && (
        <div className="field">
          <span className="label">Duration</span>
          <div className="row">
            <div className="input-suffix" style={{ flex: 1 }}>
              <input className="input input-big" inputMode="numeric" placeholder="0" value={f.hours} onChange={(e) => set({ hours: e.target.value })} autoFocus />
              <span>h</span>
            </div>
            <div className="input-suffix" style={{ flex: 1 }}>
              <input className="input input-big" inputMode="numeric" placeholder="0" value={f.minutes} onChange={(e) => set({ minutes: e.target.value })} />
              <span>min</span>
            </div>
          </div>
          <div className="chips">
            {[[0, 30], [0, 45], [1, 0], [1, 30], [2, 0]].map(([h, m]) => (
              <button key={`${h}${m}`} className="chip" onClick={() => set({ hours: String(h), minutes: String(m) })}>
                {h ? `${h} h` : ''}{h && m ? ' ' : ''}{m ? `${m} min` : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {type?.unit === 'steps' && (
        <div className="field">
          <span className="label">Steps</span>
          <div className="input-suffix">
            <input className="input input-big" inputMode="numeric" placeholder="0" value={f.cAmount} onChange={(e) => set({ cAmount: e.target.value.replace(/\D/g, '') })} autoFocus />
            <span>steps</span>
          </div>
          <div className="chips">
            {[15000, 20000, 25000, 30000].map((n) => (
              <button key={n} className="chip" onClick={() => set({ cAmount: String(n) })}>{n.toLocaleString('nb-NO')}</button>
            ))}
          </div>
          <p className="hint">Nothing below 15 000. 15 000 steps = 5 pts, then +2.5 pts for every full 5 000 more. Steps logged the same day are added together.</p>
        </div>
      )}

      {type?.custom && (
        <div className="field">
          <span className="label">Amount</span>
          <div className="input-suffix">
            <input className="input input-big" inputMode="decimal" placeholder="0" value={f.cAmount} onChange={(e) => set({ cAmount: e.target.value })} autoFocus />
            <span>{type.unit}</span>
          </div>
        </div>
      )}

      {isNewCustom && (
        <section className="card stack">
          <div className="field">
            <span className="label">Activity</span>
            <input className="input" placeholder="e.g. Cross-country skiing" value={f.cName} onChange={(e) => set({ cName: e.target.value })} />
          </div>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <div className="field" style={{ flex: 1 }}>
              <span className="label">Metric</span>
              <input className="input" placeholder="km, h, laps…" value={f.cMetric} onChange={(e) => set({ cMetric: e.target.value })} />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <span className="label">Points per {f.cMetric.trim() || 'unit'}</span>
              <input className="input" inputMode="decimal" placeholder="e.g. 1" value={f.cPpu} onChange={(e) => set({ cPpu: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <span className="label">Amount</span>
            <input className="input" inputMode="decimal" placeholder="0" value={f.cAmount} onChange={(e) => set({ cAmount: e.target.value })} />
          </div>
          {!existing && (
            <label className="row small" style={{ gap: 8 }}>
              <input type="checkbox" checked={f.saveCustom} onChange={(e) => set({ saveCustom: e.target.checked })} />
              Save as one of my activities
            </label>
          )}
        </section>
      )}

      {type || isNewCustom ? (
        <>
          <div className="field">
            <span className="label">Note (optional)</span>
            <input className="input" placeholder="Where, who with…" value={f.note} onChange={(e) => set({ note: e.target.value })} />
          </div>
          <div className="points-preview">
            <span style={{ fontWeight: 700 }}>Points</span>
            <span className="big num">{formatPoints(addsPoints)}</span>
          </div>
          {sameDayAmount > 0 && (
            <p className="hint">
              {sameDayAmount.toLocaleString('nb-NO')} steps already logged that day, so the day's total
              is {(sameDayAmount + amount).toLocaleString('nb-NO')}.
            </p>
          )}
          {type?.unit === 'day' && (
            <p className="hint">A full day on the slopes counts as {formatPoints(type.pointsPerUnit)} pts, max once per day.</p>
          )}
          {type?.dailyCap != null && type.unit !== 'day' && (
            <p className="hint">{type.name} counts for max {formatPoints(type.dailyCap)} pts per day, however long the session.</p>
          )}
          <button className="btn btn-primary btn-full" onClick={save} disabled={!valid}>
            {existing ? 'Save changes' : 'Save activity'} · {dayLabel(f.date)}
          </button>
          {existing && <button className="btn btn-danger btn-full" onClick={remove}>Delete activity</button>}
        </>
      ) : (
        <p className="empty">Pick an activity above.</p>
      )}
    </main>
  );
}

export default function LogActivity() {
  const { id } = useParams();
  const { user } = useAuth();
  const { list, loading } = useMyActivities(user.uid);
  const userDoc = useUserDoc(user.uid);
  const existing = id ? list.find((a) => a.id === id) : null;

  return (
    <>
      <TopBar back={null} title={id ? 'Edit activity' : 'Log activity'} />
      {id && loading ? <Loading />
        : id && !existing ? <p className="empty">Activity not found.</p>
        : <LogForm key={existing?.id || 'new'} existing={existing} customTypes={userDoc.customTypes || []} user={user} myActivities={list} />}
    </>
  );
}
