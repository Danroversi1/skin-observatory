# Setup

Do these in order. Nothing here touches the current ChatGPT Sites deployment or any DNS.

## 1. GitHub

1. Create a **private** repository, e.g. `Danroversi1/skin-observatory`.
2. Push this folder to its `main` branch. `main` is the production branch.

## 2. Supabase (dedicated project)

1. Create a new project named `skin-observatory`. Do not use "Studio".
2. SQL Editor → run `supabase/migrations/0001_init.sql`.
3. Make yourself the first owner (SQL Editor, once, with your email in lowercase):
   ```sql
   insert into public.project_invites (email, role) values ('you@example.com', 'owner');
   ```
   The invitation is claimed the first time you sign in. After that, invite collaborators from the form at the bottom of `/review`.
4. Authentication → URL Configuration:
   - Site URL: your production URL.
   - Redirect URLs: `https://<production-domain>/auth/callback`, `https://*-<team-slug>.vercel.app/auth/callback` (previews), `http://localhost:3000/auth/callback`.
5. Authentication → Sign In / Providers: keep Email enabled (magic link). The built-in email sender is rate-limited to a few messages per hour; add custom SMTP before inviting a group.
6. Note the Project URL, the anon (publishable) key, and the service-role (secret) key from Project Settings → API.

## 3. Vercel

1. New Project → import the GitHub repository. Framework: Next.js. Production branch: `main`. Every other branch gets a preview deployment automatically.
2. Project Settings → Environment Variables:

   | Name | Environments | Notes |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview | anon / publishable key |
   | `NEXT_PUBLIC_SITE_URL` | Production | e.g. `https://skin-observatory.vercel.app` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Production | mark Sensitive; server only |
   | `VERCEL_WEBHOOK_SECRET` | Production | from step 3 below; mark Sensitive |
   | `VERCEL_PROJECT_ID` | Production | Project Settings → General |

3. Team Settings → Webhooks → Create:
   - URL: `https://<production-domain>/api/webhooks/vercel`
   - Events: `deployment.succeeded`, `deployment.error`, `deployment.canceled`
   - Projects: this project only.
   - Copy the secret shown once into `VERCEL_WEBHOOK_SECRET`, then redeploy.

   Account-level webhooks require a Vercel Pro or Enterprise team. On Hobby, skip the webhook and give the runner `VERCEL_TOKEN` + `VERCEL_PROJECT_ID` instead; it then confirms deployments by asking Vercel directly.
4. Leave any custom domain where it is until the Vercel version is verified.

## 4. Old comments (Cloudflare D1)

If you can export the old database:

```
npx wrangler d1 execute <DB_NAME> --remote --json --command "select * from comments" > export.json
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-d1.mjs export.json --dry-run
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-d1.mjs export.json
```

The script prints every row it skips and why, keeps original ids so it can be re-run, and imports notes that were mid-revision as `pending` so you can re-approve them. The old table and column names were not available when this was written; if the dry run skips rows for "missing id or comment text", adjust the column names in `pick()` calls.

## 5. Runner

See `docs/RUNNER.md`. Until a runner is started, `/review` shows "Runner not connected" and approved notes wait in the queue.

## 6. Verify on a preview before production

Push a branch, open its preview URL, and check:

1. Sign in by magic link with the owner email.
2. Select text → "Comment on this" → the quote and section are filled in → submit.
3. In a private window, confirm an un-invited account cannot submit and `/review` shows no notes.
4. `/review` as owner: Approve & queue. Click it twice quickly; one job appears.
5. With the runner off: banner reads "Runner not connected" and the job says it is not in progress.
6. With the runner on: stages advance, and the note becomes resolved only after Vercel reports the production deployment ready.
