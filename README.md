# Skin Observatory: A Young Investigator’s Journey

Documentary development site. Standard Next.js (App Router) for Vercel, Supabase for Postgres, sign-in and the revision queue.

**Status of this repository:** the platform (sign-in, selected-text comments, owner review, durable queue, runner, signed Vercel webhook) is implemented. The page content was rebuilt from the project brief because the original ChatGPT Sites source was not available. Four sections show a visible "Not yet migrated" notice and must be restored from the original source: the full story map and editorial decisions, the week-by-week timeline, the Niger school-year and travel-window caveats, and the sources list. See `content/site.ts` (`awaitingSource`).

## Layout

| Path | What it is |
| --- | --- |
| `content/site.ts` | All site copy and figures |
| `app/page.tsx`, `app/globals.css` | The public page and design |
| `components/Feedback.tsx` | Select text → feedback panel |
| `app/review`, `components/ReviewBoard.tsx` | Notes, queue status, owner actions, invitations |
| `app/api/webhooks/vercel/route.ts` | Signed Vercel deployment webhook |
| `supabase/migrations/0001_init.sql` | Tables, roles, RLS, queue functions |
| `runner/` | Background revision runner (runs off Vercel) |
| `scripts/import-d1.mjs` | Import comments exported from the old D1 database |
| `docs/SETUP.md` | Step-by-step account setup |
| `docs/RUNNER.md` | Runner behaviour, providers, cost, restart safety |

## Local development

```
cp .env.example .env.local   # fill in the public Supabase values
npm install
npm run dev
```

Without Supabase values the site still builds and renders; commenting and the review board say plainly that they are not configured.

## Roles

- **owner**: approve, dismiss, retry, invite. Can also comment.
- **editor**, **commenter**: submit and read notes.
- Signed-in users without an invitation, and anonymous visitors, can read the public page only.

Roles live in `project_members` and are enforced in the database. There is no email check in application code.
