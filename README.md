# Daily Check-in Bot + HR Dashboard

Two services sharing one Supabase database:

- **`bot/`** — Discord bot. DMs every active employee at 9am and 4pm, logs replies.
- **`web/`** — Next.js HR dashboard. Manage employees, view 30-day reply grid, generate AI reports.
- **`supabase/migrations/001_init.sql`** — schema for both (`employees`, `daily_logs`, `reports`).

## 1. Set up Supabase

1. Create a project at supabase.com (or use an existing one).
2. Open the SQL editor and run `supabase/migrations/001_init.sql`.
3. Grab from Project Settings → API: `Project URL`, `service_role` key (keep this secret, server-side only).

## 2. Set up the Discord bot

1. Go to the Discord Developer Portal → New Application → Bot.
2. Under **Bot**, enable these Privileged Gateway Intents: `SERVER MEMBERS INTENT`, `MESSAGE CONTENT INTENT`.
3. Copy the bot token.
4. Invite the bot to your server with the `bot` scope (no special permissions needed beyond sending DMs — DMs work as long as the bot shares a server with the user and the user allows DMs from server members).
5. Get each employee's Discord **User ID**: enable Developer Mode in Discord (Settings → Advanced), then right-click a user → Copy User ID.

```bash
cd bot
cp .env.example .env
# fill in DISCORD_BOT_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY, TIMEZONE
npm install
npm start
```

## 3. Set up the HR dashboard

```bash
cd web
cp .env.local.example .env.local
# fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY, AUTH_SECRET
npm install
npm run dev
```

Open http://localhost:3000 — you'll land on `/login`. Default credentials (change via `ADMIN_USERNAME`/`ADMIN_PASSWORD` in `.env.local`):

- **Username:** `admin`
- **Password:** `admin123`

After login it redirects to `/dashboard`. Add employees under `/employees` first (name, employee ID, Discord user ID); the bot only messages employees marked `active`.

## How the conversation logic works

- **Morning prompt**: checks yesterday's evening reply.
  - If it was classified as *not completed* → "What about {task}? How's that going?"
  - If completed (or no evening log exists) → "What are you working on today?"
- **Evening prompt**: checks today's morning reply.
  - If a task was captured → "How did {task} go today?"
  - Otherwise → generic "What did you work on today?"
- Every reply is run through OpenAI (`gpt-4o-mini`) to extract a short `task_summary` and a `task_completed` boolean, which feeds the *next* prompt. This is what makes the two daily messages reference each other.
- After logging a reply, the bot sends a short acknowledgment ("Nice, carry on!", etc.).

## Dashboard tabs

- **Employees** — add/remove, toggle Active/Leave. Employees on leave are skipped by the bot's scheduler automatically (it only queries `status = active`).
- **Dashboard** — 30-day grid, 2 cells/day (AM/PM), green = replied, red = no reply. Click a cell for the full Q&A. "Report" button per row calls `/api/generate-report`, which pulls that employee's logs and asks OpenAI for a performance summary (also cached in the `reports` table).

## Login

`middleware.ts` gates every route except `/login` and `/api/login` behind a session cookie. `POST /api/login` checks the submitted username/password against `ADMIN_USERNAME`/`ADMIN_PASSWORD` and, on success, sets an httpOnly cookie whose value is `AUTH_SECRET`; the middleware just checks the cookie equals that secret. This is a single shared-admin gate (no per-user accounts, no password hashing) — enough to keep the dashboard off the open internet, not a substitute for real multi-user auth. If you outgrow "one HR admin," swap this for Supabase Auth.

`AUTH_SECRET` must be set (there's no fallback) or login will fail with a 500 — generate one with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Notes / things to decide before production

- The bot process needs to stay running 24/7 (e.g. a small VPS, Railway, Fly.io, or a PM2-managed process) — cron only fires while the process is alive.
- `SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security — it's only ever used server-side (bot process, Next.js API routes), never shipped to the browser.
- Change `ADMIN_PASSWORD` from the default before deploying anywhere reachable outside your own machine.
# daily-updates-manager
