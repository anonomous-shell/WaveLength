# Wavelength

A personalized music streaming app: real accounts, official YouTube search
and playback, region-based trending, listening history, and a "For You"
section that adapts to what each person actually plays — not just what they
said once in a quiz.

## Stack

- **Next.js 14 (App Router)**, deployed on Vercel.
- **Supabase** — Postgres (accounts, play history, taste profile) + built-in
  auth (email/password with confirmation emails).
- **Official YouTube Data API v3** — search, playback (via the standard
  IFrame Player), and the regional trending chart.
- **Groq** (`llama-3.1-8b-instant` by default) — generates the "For You"
  playlist from each person's taste profile.
- **AudD.io** — Shazam-style recognition (no public/licensed Shazam API
  exists for third parties, so this is the legitimate substitute).

## Setup

### 1. Supabase project
1. Create a project at supabase.com.
2. Project Settings → API → copy the URL and anon/public key into `.env.local`.
3. SQL Editor → paste and run `supabase/schema.sql` — creates `profiles`,
   `plays`, `artist_affinity`, the `track_play_counts` view, RLS policies,
   the new-user trigger, and the `bump_artist_affinity` function.
4. Authentication → Providers: email/password is on by default. Decide
   whether to require email confirmation (Settings → Auth → "Confirm
   email") — the signup flow in this app handles both cases.
5. **If email confirmation is ON**, one manual tweak is required: Supabase's
   default confirmation link points at Supabase's own endpoint, not
   directly at your app, and won't arrive at `/auth/confirm` with the
   params that route expects. Go to Authentication → Email Templates →
   "Confirm signup" and change the link to:
   ```
   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
   ```
   Without this, clicking the emailed link will fail to create a session.

### 2. API keys
```bash
npm install
cp .env.example .env.local   # fill in Supabase, Groq, YouTube, AudD
npm run dev
```
- **Groq**: console.groq.com → API Keys.
- **YouTube Data API v3**: Google Cloud Console → enable "YouTube Data API
  v3" → create an API key. Free tier: 10,000 quota units/day. Search costs
  100 units, trending costs 1 unit per call — search is the thing to watch
  as usage grows (see Roadmap).
- **AudD**: dashboard.audd.io → free tier available.

## Architecture

```
middleware.js                  refreshes Supabase session, protects routes
lib/supabase/
  client.js / server.js        browser vs. server Supabase clients
  middleware.js                session-refresh + auth-gate logic
lib/
  youtube.js                   official Data API: search + regional trending
  groq.js                      builds the personalized playlist prompt
  taste.js                     turns quiz + affinity data into a prompt summary
  audd.js                      recognition
  geo.js                       IP → country fallback (only used if not logged in)
app/
  login/, signup/, auth/confirm/    email+password auth
  onboarding/                  one-time quiz, seeds profiles.quiz_answers
  profile/                     avatar picker + region override
  search/                      search results, same play pattern as home
  page.js                      the dashboard: For You / On Repeat / Recently
                                Played / Trending, all server-rendered
  api/
    search/route.js            GET — search, also used to resolve title+artist → videoId
    trending/route.js          GET — regional trending (used if you fetch client-side)
    plays/route.js             POST — logs a play + bumps artist affinity
    for-you/route.js           POST — regenerate the personalized playlist on demand
    recognize/route.js         POST — AudD recognition
components/
  PlayerProvider.js / MiniPlayer.js   global persistent player (not one iframe per track)
  TrackRow.js                  reusable horizontal row, used by every section
  Quiz.js, AvatarPicker.js, NavBar.js
supabase/schema.sql             run this once in the Supabase SQL editor
```

### Why a persistent player instead of an iframe per track

Streaming apps have one now-playing bar, not a player embedded in every row.
`PlayerProvider` loads the YouTube IFrame API once, keeps a single hidden
player instance, and `MiniPlayer` is the visible control bar. Clicking any
track anywhere in the app calls the same `play()` function.

### What counts as a "play"

A track only gets logged (and only bumps the taste profile) after **20
seconds of actual playback** — see `PLAY_THRESHOLD_MS` in
`PlayerProvider.js`. Without this, a misclick or someone skimming through
previews would pollute both the history and the personalization signal.

## The personalization / "simple ML" system, honestly explained

What's implemented is a **content-based, incrementally-updated preference
model** — not a trained neural network. That's a deliberate choice, not a
shortcut: a new app has almost no interaction data per user, and a real
trained model needs a lot of it to beat simpler methods. Here's exactly how
it works:

1. **`artist_affinity` table** — one row per (user, artist), with a
   `weight` that goes up every time that artist gets played.
2. **Time decay** — `bump_artist_affinity()` (in `schema.sql`) doesn't just
   increment; it decays the existing weight based on how long since it was
   last bumped (`exp(-days_since / 30)`), then adds 1. So an artist someone
   listened to constantly last year but hasn't touched since naturally
   fades, without a cron job or background process.
3. **`buildProfileSummary()`** (`lib/taste.js`) turns the top 10
   highest-affinity artists, plus the one-time onboarding quiz, into a
   compact text summary.
4. **Groq** takes that summary and reasons out 12 tracks, told explicitly
   to trust the learned behavior over the stated quiz answers when they
   disagree, and to go one layer deeper than an artist's most obvious hit
   when affinity for them is high.

This is a legitimate, standard recommender-system technique (closer to
what's sometimes called a "content-based" or "preference-vector" model) —
just don't market it internally or externally as "a trained ML model,"
since that implies something this isn't. If real usage grows, the natural
next step (see Roadmap) is collaborative filtering across users once
there's enough shared listening data to make that outperform the current
per-user approach.

## Deploying on Vercel

1. Push this to a GitHub repo, import it in Vercel.
2. Add all five env vars from `.env.example` in Vercel's Project Settings →
   Environment Variables (same values as `.env.local`).
3. In Supabase → Authentication → URL Configuration, add your Vercel domain
   (and `http://localhost:3000` for local dev) to the allowed redirect URLs
   — otherwise the email-confirmation link will fail to redirect back.
4. Deploy. Vercel's serverless functions are stateless per-request, which
   is fine here since all state lives in Supabase, not in memory — the one
   exception is the in-memory `ytmusicInstance`-style singleton pattern
   this app doesn't use anymore, so there's nothing to worry about there.

## Roadmap

1. **Cache YouTube search results** (`title+artist → videoId`) — you'll
   re-search the same tracks across users constantly; a Redis or Postgres
   cache cuts quota usage and latency a lot. This matters more than
   anything else here once you have real traffic.
2. **Rate-limit `/api/for-you`, `/api/recognize`, `/api/search`** — all
   three hit metered or quota-limited external APIs; without limits, one
   user (or bug) can exhaust your daily YouTube quota or Groq/AudD budget.
   `@upstash/ratelimit` is a common lightweight fit.
3. **Move "For You" generation off the hot path.** Right now `page.js`
   calls Groq synchronously on every home-page load, which is slow and
   burns API calls even when nothing's changed. Generate it once after a
   meaningful batch of new plays (e.g. via a cron/edge function) and cache
   the result in a `playlists` table instead.
4. **Collaborative filtering, once there's cross-user data.** The current
   model only looks at one person's history. With enough users, "people
   who liked X also liked Y" outperforms pure content-based scoring —
   that's a genuinely different (and heavier) system, worth it once there's
   real usage to learn from.
5. **OAuth login (Google/Apple)** — email/password is the simplest to wire
   up first; Supabase Auth supports OAuth providers with a config change
   and no code changes to the app itself.
6. **Real-time now-playing** via Supabase Realtime, if you ever want a
   "friends are listening to" feature.
