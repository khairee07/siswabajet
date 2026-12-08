# SiswaBajet

Bilingual (BM/EN) campus budget tracker and split-bill app for Malaysian students.
React + Vite + Firebase (Auth, Firestore) + Gemini AI. Installable PWA.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`
3. `npm run dev`

Scripts: `npm run lint` (typecheck), `npm test` (unit tests), `npm run build`.

## Deploy to Vercel

1. Import the repo in Vercel (framework: Vite is detected from `vercel.json`).
2. Add the environment variable `GEMINI_API_KEY`.
3. In Firebase Console > Authentication > Settings > Authorized domains, add your Vercel domain.
4. Publish `firestore.rules` (Firebase Console > Firestore > Rules).

## Security notes

- Every `/api/ai/*` call needs a valid Firebase sign-in token (verified server-side) and is
  rate-limited per user. Without a token the API answers 401.
- Firestore rules are default-deny; each user can only read and write their own data.
- Recommended in Google Cloud Console: restrict the Firebase Web API key to your domains, and
  turn on Firebase App Check.

## Project layout

- `api/ai/[action].ts` - the single AI endpoint (chat, insights, scan-receipt). Used by Vercel
  and by `server.ts` for local/AI Studio runs.
- `src/store.ts` - date helpers (Asia/Kuala_Lumpur), budget metrics, cumulative carry-over, CSV export.
- `src/firebaseSync.ts` - Firestore listeners and writes.
- `tests/` and `src/*.test.ts` - unit tests (`npm test`).
