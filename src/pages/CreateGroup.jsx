import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TopBar } from '../components/ui';
import { createGroup } from '../firebase/data';
import { todayKey, weekStart, addDays, isoWeek, weekRangeLabel } from '../lib/week';
import { formatMoney } from '../lib/standings';

const CURRENCIES = ['kr', '€', '$'];

export default function CreateGroup() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const thisWeek = weekStart(todayKey());
  const nextWeek = addDays(thisWeek, 7);
  const [f, setF] = useState({ name: '', target: '50', penalty: '100', currency: 'kr', startWeek: thisWeek });
  const set = (p) => setF((s) => ({ ...s, ...p }));

  const target = parseFloat(f.target.replace(',', '.'));
  const penalty = parseFloat(f.penalty.replace(',', '.'));
  const valid = f.name.trim() && target > 0 && penalty >= 0 && f.currency.trim();

  const submit = () => {
    if (!valid) return;
    const id = createGroup({ name: f.name.trim(), target, penaltyPerPoint: penalty, currency: f.currency.trim(), startWeek: f.startWeek }, user);
    navigate(`/g/${id}`, { replace: true });
  };

  return (
    <>
      <TopBar back="/" title="New group" />
      <main className="page">
        <div className="field">
          <span className="label">Group name</span>
          <input className="input" placeholder="e.g. Jakob & Magnus" value={f.name} onChange={(e) => set({ name: e.target.value })} autoFocus />
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="field" style={{ flex: 1 }}>
            <span className="label">Points per week</span>
            <input className="input" inputMode="decimal" value={f.target} onChange={(e) => set({ target: e.target.value })} />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <span className="label">Penalty per missing point</span>
            <input className="input" inputMode="decimal" value={f.penalty} onChange={(e) => set({ penalty: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <span className="label">Currency</span>
          <div className="chips">
            {CURRENCIES.map((c) => (
              <button key={c} className={`chip${f.currency === c ? ' active' : ''}`} onClick={() => set({ currency: c })}>{c}</button>
            ))}
            <input className="chip" style={{ width: 110 }} placeholder="Other" value={CURRENCIES.includes(f.currency) ? '' : f.currency}
              onChange={(e) => set({ currency: e.target.value })} maxLength={8} />
          </div>
        </div>
        <div className="field">
          <span className="label">First week that counts</span>
          <div className="chips">
            {[[thisWeek, 'This week'], [nextWeek, 'Next week']].map(([m, l]) => (
              <button key={m} className={`chip${f.startWeek === m ? ' active' : ''}`} onClick={() => set({ startWeek: m })}>
                {l} (w{isoWeek(m).week}, {weekRangeLabel(m)})
              </button>
            ))}
          </div>
        </div>
        {valid && (
          <p className="hint">
            Example: 42 points in a week is {target - 42 > 0 ? `${target - 42} short` : 'enough'}, which costs{' '}
            {formatMoney(Math.max(0, target - 42) * penalty, f.currency)}.
          </p>
        )}
        <button className="btn btn-primary btn-full" disabled={!valid} onClick={submit}>Create group</button>
      </main>
    </>
  );
}
