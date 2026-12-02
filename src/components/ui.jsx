import { useNavigate, Link } from 'react-router-dom';
import { formatPoints } from '../lib/activities';

export function TopBar({ title, back, right }) {
  const navigate = useNavigate();
  return (
    <header className="topbar">
      <div className="topbar-left">
        {back !== undefined ? (
          <>
            <button className="topbar-back" aria-label="Back" onClick={() => (back ? navigate(back) : navigate(-1))}>‹</button>
            <span className="topbar-title">{title}</span>
          </>
        ) : (
          <Link to="/" className="wordmark"><b>50</b>PTS</Link>
        )}
      </div>
      {right}
    </header>
  );
}

export function Avatar({ name, photoURL, size = 36 }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (photoURL) return <img className="avatar" src={photoURL} alt="" style={style} referrerPolicy="no-referrer" />;
  return <div className="avatar" style={style}>{(name || '?').trim().charAt(0).toUpperCase()}</div>;
}

export function ProgressRing({ value, target, size = 168, stroke = 14 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, target ? value / target : 0));
  const done = value >= target;
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#efebe4" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={done ? 'var(--good)' : 'var(--accent)'} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="ring-center">
        <div className="ring-num num">{formatPoints(value)}</div>
        <div className="ring-of">of {target} pts</div>
      </div>
    </div>
  );
}

export function Bar({ value, target }) {
  const pct = Math.max(0, Math.min(100, target ? (value / target) * 100 : 0));
  return <div className={`bar${value >= target ? ' done' : ''}`}><div style={{ width: `${pct}%` }} /></div>;
}

export function Loading() {
  return <div className="empty" style={{ paddingTop: 80 }}>Loading…</div>;
}
