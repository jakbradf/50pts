# 50PTS

Collect 50 cardio points every week. Every point you're short costs a penalty
(default 100 kr) that goes into the group pot, shared equally at the end of the year.

Live: https://50pts.bradford.no

## Points

| Activity | Points |
|---|---|
| Running, walking, cross-country skiing | 1 per km |
| Cycling | 0.5 per km |
| Weight lifting | 7.5 per hour, max 7.5 per day |
| Padel, tennis, badminton, football | 7.5 per hour |
| Swimming, elliptical, rowing, circuit training | 10 per hour |
| BJJ | 7.5 per hour, max 10 per day |
| Skateboarding | 7.5 per hour, max 7.5 per day |
| Alpine skiing, snowboarding | 5 per full day (max 5 per day for the two combined) |
| Steps | 0 below 15,000; 15,000 = 5, then +2.5 per full 5,000 (per day) |
| Custom | your own activity, metric and points per unit |

## How it works

- Sign in with Google. Activities are logged once per person and count in every group you're in.
- Weeks run Monday–Sunday. A week is charged once it's over; the current week is shown live.
- A member's weeks count from the later of the group's first week and the week they joined.
- Pot per ISO year = sum of all penalties, split equally between members.
- Offline-first: data is cached on the device (Firestore IndexedDB cache) and synced when online.

## Stack

React 19 + Vite, Firebase (Auth + Firestore), vite-plugin-pwa, GitHub Pages. Same as the matchplay app,
and it shares matchplay's Firebase project (`matchplay-ae9f6`) using its own `pts_*` collections.

```bash
npm install
npm run dev      # local
npm test         # points / penalty maths
npm run build && npm run deploy   # publish to gh-pages
```

## One-time setup

1. DNS for bradford.no: `CNAME 50pts -> jakbradf.github.io`
2. GitHub repo Settings > Pages: source = `gh-pages` branch, custom domain `50pts.bradford.no`, enforce HTTPS.
3. Firebase console (matchplay-ae9f6) > Authentication > Settings > Authorized domains: add `50pts.bradford.no`.
4. Firebase console > Firestore > Rules: add the blocks in `firestore.rules` next to matchplay's rules.

## Later

- Native iOS/Android via Capacitor (`capacitor.config.json` is in place; needs native Google sign-in).
- Imports: Strava (OAuth + webhook, needs a small backend such as a Cloud Function), Garmin (partner API
  approval), Apple Health / Google Health Connect (native app only).
