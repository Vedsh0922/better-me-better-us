# Better Me, Better Us ❤️

A mobile-first, two-person journal. The space creator owns the daily checklist, self-ratings, reflections and goals. The invited partner can share optional reviews and notes. Both see shared progress and conversations. There is no combined relationship score. No location, device contacts or message tracking.

React, Vite, TypeScript, Tailwind, Motion, Lucide, React Router, Recharts and a lazy Three.js/Fiber/Drei scene. Supabase provides Auth, PostgreSQL and database-enforced row security. GitHub Pages serves static files. No paid API or server is required.

## Local setup

Use Node.js 24 LTS, npm, a modern browser, a free Supabase project, and Git and a GitHub account for deployment. From the repository root:

```sh
npm ci
cp .env.example .env.local
```

PowerShell: `Copy-Item .env.example .env.local`. If PowerShell blocks npm scripts use `npm.cmd` instead of `npm`. In `.env.local` set:

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_WITH_YOUR_PROJECT_KEY
```

Use **Connect → Project URL** and **Settings → API Keys → Publishable key**. Create a new publishable key if only legacy keys are shown. Values prefixed `VITE_` are public at build time. Never use a secret key, service role, password, database connection string or SMTP credential here or in GitHub Pages. Restart Vite or rebuild after changes. Without configuration you can open the sign-in screen but cannot sign in or save anything.

## Supabase Free setup

1. Create a new project on the Free plan. Save its database password in a password manager. Leave the Data API enabled for `public`; do not expose `private`.
2. In **SQL Editor → New query**, paste and run **all** of `supabase/migrations/001_pair.sql`, then run `supabase/migrations/002_records.sql` as a separate query. Each is a transaction. Run once in order on an empty project, as the project administrator. Do not disable RLS. These migrations target Supabase's built-in `auth.users`, `auth.uid()`, `anon` and `authenticated` roles.
3. In **Authentication → URL Configuration**, set Site URL to your final HTTPS URL including the trailing slash and repository name. Allow that exact URL and `http://localhost:5173/` for redirects. For local-only testing use the localhost URL as Site URL. Do not add `#/...` to these URLs. Enable Email/password under Authentication providers, disable anonymous sign-ins, and set minimum password length to at least 8.
4. **Choose an email setup before registering.** Supabase's [built-in email sender](https://supabase.com/docs/guides/auth/auth-smtp) is restricted to project team addresses and rate limited. Do not give your partner admin privileges to receive mail. For a two-person setup without SMTP, use **Authentication → Users → Add user → Create new user**, enter each person's own email and unique password privately, select auto-confirm and sign in normally. Disable public signups when both accounts exist. Without SMTP, non-team password resets must be handled by the project admin through Auth user management. For in-app registration with confirmation and email recovery, configure a free SMTP allowance (e.g. Brevo Free with a verified sender if eligible) in Supabase Auth settings only. Keep email confirmation enabled and test delivery. Don't enable a paid plan or add a paid domain just to run this app.
5. Run `npm run dev` and open the URL printed by Vite. On the personal account select **Create my space**, then **Relationship → Generate invitation code**. Share directly, not publicly. The other person signs in on their own device and selects **Join with code**. A new code replaces the previous one. It expires in 24 hours and can be redeemed only once. One account has one permanent role and space, so don't create two spaces.

## Privacy, history and sync

- Private: journal drafts and entries, personal goal notes, preferences. Shared: task checkmarks, text and notes, self-ratings, submitted reviews including examples, goals, status history and conversation threads. Database administrators can access database contents; this is not end-to-end encryption. Use trusted devices and sign out on shared devices. Supabase persists the login session in browser storage.
- Daily rows use local civil dates, not UTC midnight. Timestamps are displayed in device-local time. When travelling, a saved date remains the original calendar label. Editing a checklist preserves saved dates; a new day copies the last earlier list with all notes and checks cleared. A review stores eight ordered category items atomically. A missing review is not a zero. Weekly periods start Monday. Averages include only recorded days in the filter. The activity map counts kinds of activity, not quality.
- Database triggers update a per-member revision. The app checks it on focus, reconnect and every 30 seconds while visible, reading permitted history in pages only when changed. No Realtime subscription is needed. Changes to private records don't change the partner's revision. Existing records use timestamp-checked updates to detect stale edits. If a save fails, copy any unsaved text before reloading, compare with the saved version, then retry manually. Don't close the tab before **Saved**, **Draft saved** or **Entry saved**. No offline write queue. Journal drafts autosave online after a short pause. Explicitly save to count an entry.
- Settings → Gentle reminders is off by default. These are in-app only while open: new feedback or replies, plus an evening reflection prompt for the creator. No background push or rating requests.

## Verify and build

```sh
npm test
npm run build
npx playwright install chromium --only-shell
node tests/browser.mjs
npm run preview
```

Tests use disposable PGlite PostgreSQL with simulated Auth identities for policy checks. Browser tests exercise a Vite test server with intercepted test-only API responses, plus production `dist` for the offline screen. They don't access a real project. Before using sensitive data, sign in on two devices, redeem a code, try a second redemption, save and edit yesterday and today, check the other device after refocusing, verify no partner journal route/export, and try offline and reconnect. Check confirmation and reset email delivery if using SMTP.

## GitHub Pages (₹0 target)

1. Create an empty **public** repository on GitHub Free. Source and built assets will be public. Do not include `.env.local`, exports or backups. Use an account with no untrusted sites sharing its `username.github.io` origin; project paths share browser storage. Review the staged files before committing.
2. Set **Settings → Pages → Source → GitHub Actions**. Add the two public environment values above with identical names in **Settings → Secrets and variables → Actions → Variables**. Do not add privileged credentials. Keep both the project and GitHub account on free plans.
3. Push this folder, including the lockfile, migrations and `.github/workflows/pages.yml`, to `main`. For a new local repository:

```sh
git init -b main
git add .
git status
git commit -m "Build Better Me, Better Us"
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

4. The workflow tests, type-checks, builds and publishes only `dist`. Check Actions for the resulting `https://USERNAME.github.io/REPOSITORY/` URL. Vite uses `base: './'`, hash routing and relative manifest/service-worker links, so project and root Pages sites work. Update the Auth URLs above. Run the workflow manually after changing variables.

## Install on a phone

Visit the HTTPS site online first. On Android Chrome use Settings → Install Better Us when available, or browser menu → Install app/Add to Home screen. On iPhone use Safari → Share → Add to Home Screen → Open as Web App. Launch from the icon. Standalone mode uses a scoped service worker in production only. It caches just the static offline fallback, not authenticated pages or API data. The offline screen reloads when connectivity returns.

## Backups

Settings downloads JSON: private journal including drafts (creator only), shared numeric rating history, or a month's ratings, daily task percentages and goal changes. These are readable exports, **not** full database backups. Store encrypted outside the repo and delete unneeded copies.

For an administrator backup install a compatible PostgreSQL client. From **Connect**, take the direct connection or session pooler host, port and username. Outside the repository, on an encrypted volume, run `pg_dump -W -h HOST -p PORT -U USER -d postgres -Fc -n public -n private -f better-us.dump` with `PGSSLMODE=require` in the environment. Enter the database password only at the prompt. Check with `pg_restore -l better-us.dump`. This covers application schema/data, not managed Auth identities. Preserve Auth separately using [Supabase's backup and restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore); restore only into an isolated compatible project with matching Auth UUIDs. Test restoration and RLS before relying on a backup. Repeat regularly and before migrations.

## Limits and troubleshooting

Free quotas and eligibility can change. Supabase may pause inactive projects and limits database size, traffic and email. Keep periodic backups; don't assume managed recovery or guaranteed uptime. Full permitted history is loaded into memory after changes, appropriate for two personal accounts, not a high-volume service. GitHub Pages has public-hosting and bandwidth limits. Monitor usage and stop or export before reaching limits. No automatic paid fallback.

- Setup warning: check the URL format, `sb_publishable_` prefix and restart/rebuild. A blank Pages site usually means the wrong deployment source or missing `dist` assets.
- Missing RPC/table or permissions: ensure both migrations completed on the project matching the URL, then refresh. Do not work around errors with elevated keys.
- Invalid invitation: check the signed-in account and request a new code. If accidentally paired, stop sharing and consult the project administrator; there is no automatic role switch or destructive reset.
- Stale or failed sync: check connectivity and project status, keep unsaved text safe, refresh and sign back in if needed. Install unavailable: check HTTPS, production build and browser support. With reduced motion, data saver or limited graphics the decorative scene falls back to a static heart.
