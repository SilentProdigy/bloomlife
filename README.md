# BloomLife

A mobile-first wellness garden built with Next.js App Router, React, TypeScript, Tailwind CSS, Framer Motion, Lottie and Supabase. BloomLife is a general wellness journal. It does not diagnose conditions or recommend treatment.

## Run locally

Use Node.js 22.18+ or 24 and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. You can explore the sample week with Alex, then choose **Settings → Start fresh** for a blank local profile. The sample is synthetic. The app uses local dates and stores entries on the current browser. Clearing browser data removes local records. Use **Settings → Export my data** for a JSON copy.

## Install and deploy

1. Import this repository into Vercel as a Next.js app. Set the build command to `npm run build`. The second half of the build generates the offline service worker and stamps the cache with the deployment's build ID.
2. Deploy over HTTPS. No environment variables are necessary for local profiles. Set up the optional services below and redeploy to enable them.
3. Open the deployed URL online and wait for the initial assets to load. On Android, use **Settings → Install BloomLife** or the browser install menu. On iOS use **Safari → Share → Add to Home Screen**. For local PWA testing run `npm run build && npm start` and open localhost.
4. Close existing tabs and the installed app to activate an updated worker. The worker caches only the app shell and bundled assets. Authentication, AI and family requests require a connection.

## How it works

- Tap + to log an increment, or open a quest to edit today's total. Change personal goals for today and future days. Previous days retain their original targets.
- Each completed quest earns ten petals. Edits recalculate points. Return a plant first if an edit would spend more petals than you have earned. Ten completed quests advance a level. Plants are virtual and have no cash value.
- Choose a 30-day challenge under **My garden**. Tap a day in the weekly graph to inspect the day's mood, reflection and progress.
- Plan recipes or custom meals by date. Expand recipes to add ingredients to groceries. Tick a meal to count it once. Avoid logging the same meal manually too.
- Add dated appointments and notes in **Health care**. The bell lists overdue visits and the upcoming week. These reminders are in-app. Optional push is a separate generic daily check-in.

## Connect Supabase

Use a dedicated project. Run [supabase/setup.sql](supabase/setup.sql) once in the SQL editor on a new project. Keep `bloom_private` out of the exposed Data API schemas. The script creates profile storage, row-level policies, a roster function with limited output, and per-account push subscriptions. Confirm the public schema is exposed and Supabase email sign-in is enabled. Set the Auth site URL and allowed redirect URLs to the app origin, including localhost for development.

Copy `.env.example` to `.env.local` for development. Add the same values to your Vercel environment. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Keep privileged keys server-side.

Use **Settings → Email sign-in link**. Open the link in the same browser used to request it. The cloud profile is separate from the demo and guest logs. Offline changes on a signed-in device queue locally. A revision mismatch prompts a choice between the cloud copy and device copy in Settings. The profile is one JSON document. Avoid editing it in multiple tabs. Sign out on shared devices and avoid storing sensitive medical information. Resetting a profile clears its wellness records. Leave any family circle and disable push separately.

In **Family circle**, create a group and privately share the invite code with another signed-in user. Anyone with the invitation can join. The group shares only display names, week dates and quest totals. Open or refresh the circle to update the group. Weeks start on Monday. Test with two different accounts before inviting users.

## Optional services

**Companion.** Add `OPENAI_API_KEY` and optionally `OPENAI_MODEL` on the server. Signed-in users can ask AI to pick a quest. Only a mood index and the numbers of incomplete quests are sent after an explicit tap. The server restricts responses to an eligible index. Tips come from the app. Local suggestions work without AI. A per-process cooldown limits requests during the pilot. Set provider budgets and durable rate limits before wider access.

**Push.** Generate keys with `npx web-push generate-vapid-keys`. Configure `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (a mailto contact), `SUPABASE_SECRET_KEY` and a strong random `CRON_SECRET`. The server uses the secret key only to read and prune push subscriptions. Use **Settings → Enable on this device** on a supported browser after signing in. The Vercel cron targets 01:00 UTC daily (09:00 Philippine time). Test by invoking GET /api/reminders with the cron secret as a Bearer token in a test environment. There is one active subscription per account. Daily notifications continue after sign-out until disabled. The pilot job handles up to 500 accounts per run. Scale with a queue for larger groups.

## Verification

```sh
npm run check
npm test
npm run build
npm start -- -p 3040
# In another terminal
npx playwright install chromium
npx playwright test tests/browser.spec.ts --workers=1
```

The tests use a local PostgreSQL engine with a simulated Auth user ID. They cover cross-account access, circle joins, date handling, points, challenges and key browser flows. Set CHROME to a Chromium executable or BASE_URL to a running production build. For a real deployment, also verify email redirects, two-device sync and conflict handling, actual OS installation, notification delivery and AI availability with the configured services.
