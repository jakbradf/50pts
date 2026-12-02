import { Link } from 'react-router-dom';
import { getActivityType, formatAmount, formatPoints } from '../lib/activities';
import { dayLabel } from '../lib/week';

export default function ActivityRow({ a, editable = true, who }) {
  const type = getActivityType(a.type);
  const inner = (
    <>
      <div className="list-ico">{type?.icon || '✨'}</div>
      <div className="list-main">
        <div className="list-title">{who ? `${who} · ` : ''}{a.name || type?.name}</div>
        <div className="list-sub">{dayLabel(a.date)} · {formatAmount(a.amount, a.unit)}{a.note ? ` · ${a.note}` : ''}</div>
      </div>
      <div className="list-right">
        {formatPoints(a.counted ?? a.points)}
        <div className="small muted" style={{ fontWeight: 600 }}>
          {a.counted != null && a.counted < a.points ? `of ${formatPoints(a.points)} · daily max` : 'pts'}
        </div>
      </div>
    </>
  );
  return editable
    ? <Link to={`/log/${a.id}`} className="list-item">{inner}</Link>
    : <div className="list-item">{inner}</div>;
}
