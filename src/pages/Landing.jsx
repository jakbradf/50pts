import { useState } from 'react';
import { signInWithGoogle } from '../firebase/auth';
import { ACTIVITY_TYPES } from '../lib/activities';

const RULES = [
  ['Running, walking, cross-country skiing', '1 km = 1 pt'],
  ['Cycling', '1 km = 0.5 pt'],
  ['Weight lifting (max 7.5 pts a day)', '1 h = 7.5 pts'],
  ['Racket sports, football, dancing', '1 h = 7.5 pts'],
  ['Swimming, elliptical, rowing, circuit training', '1 h = 10 pts'],
  ['BJJ (max 10 pts a day)', '1 h = 7.5 pts'],
  ['Skateboarding (max 7.5 pts a day)', '1 h = 7.5 pts'],
  ['Alpine skiing, snowboarding', 'full day = 5 pts'],
  ['Steps', '15 000 = 5 pts, +2.5 per 5 000'],
];

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
    </svg>
  );
}

export default function Landing({ next }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const joining = next?.startsWith('/join');

  const signIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
        setError('Sign-in failed. Try again.');
        console.error(err);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="landing">
      <div className="landing-logo"><b>50</b><br />PTS</div>
      <p className="lead">
        Collect 50 points of cardio every week. Miss the target and every missing point goes into the pot,
        shared at the end of the year.
      </p>
      <div className="rules" aria-label={`${ACTIVITY_TYPES.length} activity types`}>
        {RULES.map(([a, b]) => <div key={a} className="r"><span>{a}</span><span>{b}</span></div>)}
      </div>
      <div style={{ marginTop: 'auto' }} className="stack">
        {joining && <p className="small" style={{ color: '#d6d3ce', textAlign: 'center' }}>Sign in to join the group.</p>}
        <button className="btn btn-full google-btn" onClick={signIn} disabled={busy}>
          <GoogleG /> {busy ? 'Signing in…' : 'Continue with Google'}
        </button>
        {error && <p className="error" style={{ textAlign: 'center' }}>{error}</p>}
      </div>
    </div>
  );
}
