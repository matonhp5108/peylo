# Peylo

Peylo is a financial literacy learning platform built with Next.js, TypeScript, Tailwind CSS, Framer Motion, Supabase, and PostHog.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Sign-in requires Supabase credentials. Without them, the landing page displays but authentication is disabled.

## Maintenance mode

The recovery page is enabled by default while the Supabase project is
unavailable. Keep `NEXT_PUBLIC_MAINTENANCE_MODE=true` in local and deployment
environments. Once Supabase is recovered, set it to `false` and redeploy to
restore the full app. Dark mode is the default for new visitors; users can still
select light mode after the app is restored.

## Supabase setup

Recover the existing project before creating a replacement so its user and
learning data remain intact:

1. Sign in to the Supabase account that owns the project.
2. Open the paused project and choose **Resume project**. Supabase preserves the
   database and configuration when a project is resumed within its recovery window.
3. If the resume button is unavailable, download the database backup and Storage
   objects shown on the project overview before creating a replacement project.
4. Once the project is running, open **Project Settings > Data API** and copy the
   project URL and publishable/anon key.
5. Open **Project Settings > API Keys** and copy the service-role key. Keep this
   key server-side only.
6. Copy `.env.example` to `.env.local` and set:

   ```bash
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
   ```

7. In **Authentication > URL Configuration**, use your deployed site as the Site
   URL and add both `http://localhost:3000/auth/callback` and
   `https://YOUR_DEPLOYED_DOMAIN/auth/callback` to Redirect URLs.
8. Peylo uses Supabase email magic links, so no external OAuth client secret is
   required. The production and localhost callback URLs are tracked in
   `supabase/config.toml`; run `supabase config push` after linking a new project.
9. For a brand-new empty project only, run `supabase/schema.sql` in the SQL Editor,
   then configure the service-role and Gemini variables and run the curriculum and
   question import commands below.

Never commit the database password, service-role key, OAuth client secret, or
provider API keys. The database password is only used in a Postgres connection
string for CLI backup or restore operations.

For deployment, set `NEXT_PUBLIC_APP_URL` to the final HTTPS domain and copy the
same non-local environment variables into the hosting provider.

The service-role and Gemini API variables are server-only. Never expose them with a
`NEXT_PUBLIC_` prefix.

## Curriculum and question generation

Apply `supabase/schema.sql`, configure `NEXT_PUBLIC_SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY`, then import `backup/curriculum.json`:

```bash
npm run generate:curriculum
```

Configure one or more server-only Gemini keys (`API` through `API6`), then run
the idempotent question worker on demand or from a long-running worker. The
worker advances to the next configured key whenever a Gemini request fails:

```bash
npm run generate:questions
npm run generate:questions -- --watch
npm run generate:questions -- --lessonId money
npm run generate:questions -- --unitId foundations --limit 20
npm run generate:questions -- --conceptId compound-interest --dry-run
```

The browser never calls an AI provider. It only reads questions whose
`validation_status` is `approved`.

## Free access

Peylo has no paid tier. Every account receives double XP rewards, a two-day
streak grace period, and access to unit-start skips. Learners have up to 10
hearts; wrong answers cost one heart, and one heart regenerates every 10 minutes.
No payment provider or billing configuration is required.

## Quality checks

```bash
npm run lint
npm run build
```

## Architecture

- `src/components/app-shell.tsx`: auth gate, landing page, onboarding, and app routing
- `src/components/landing-page.tsx`: marketing landing page for unauthenticated users
- `src/components/onboarding-flow.tsx`: post-signup account setup questions
- `src/components/peylo-app.tsx`: responsive app shell, learning path, lesson runner, and gamification screens
- `src/components/friends-view.tsx`: friend search, requests, and XP leaderboard
- `Peylo.icon/`: Apple Icon Composer app icon bundle (also used for web favicons)
- `backup/generate-curriculum.ts`: imports the checked-in curriculum JSON into Supabase
- `scripts/generate-questions.ts`: idempotent background question worker
- `src/lib/server/`: AI provider, programmatic math, validation, and admin database modules
- `src/lib/learning.ts`: adaptive composition, passing, heart timing, and review scheduling
- `src/lib/user-data.ts`: Supabase data layer for profiles, progress, friends, and activity
- `src/lib/supabase/client.ts`: lazy browser client
- `src/lib/analytics.ts`: lazy PostHog initialization
- `src/app/auth/callback/route.ts`: OAuth code exchange
- `supabase/schema.sql`: profiles, progress, achievements, friendships, activity, RLS, and new-user trigger
