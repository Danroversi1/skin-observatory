# Background revision runner

`runner/index.mjs` is a long-running Node process. It must run on a machine that stays on (a small VM, a container, a Mac that doesn't sleep). It does not run on Vercel, and an interactive Claude Code or ChatGPT session is not a runner.

## What happens to an approved note

1. Owner clicks **Approve & queue** → `approve_comment()` inserts one `revision_jobs` row (unique per comment, so repeat clicks return the same job).
2. Runner calls `claim_next_job()` → job becomes `preparing`, with a 5-minute lease the runner keeps renewing.
3. Runner creates a git worktree on branch `revision/<job id>` from the production branch → `editing`. The agent edits files there.
4. Runner checks the diff. No changes, or changes outside `content/`, `components/`, `public/`, `app/page.tsx`, `app/layout.tsx`, `app/globals.css` → `action required`; nothing is published.
5. `npm ci && npm run build` → `building`. Failure → `failed` with the build output; the live site is untouched.
6. Commit (message carries `Revision-Job: <job id>`) and push to the production branch → `publishing`. Never force-pushed. If the branch moved, the runner rebases, rebuilds and pushes once more.
7. Vercel builds the push. The job becomes `resolved`, with the live URL and commit saved, only when the signed webhook (or the runner's own Vercel API check) reports that production deployment as ready. The comment's status mirrors the job, so it resolves at the same moment and not before.

There is no second publish approval: a successful build is pushed automatically.

## Restart safety

- **Runner dies mid-job:** its lease expires; the next `claim_next_job()` reclaims the job.
- **Died after pushing:** before editing, the runner searches the production branch for a commit carrying this job's id. If found it skips straight to confirming the deployment, so a revision is never made twice.
- **Died before pushing:** the worktree is discarded and the edit is redone. Nothing had been published.
- **Repeated crashes:** after 3 attempts the job is marked `failed`.
- **Duplicate webhooks:** each delivery id is recorded; repeats are ignored. Updates are guarded on `status = 'publishing'` and the commit sha.
- **Timeouts:** agent 20 min, build 15 min, deployment confirmation 20 min (then `action required`, with the commit named).
- **Retry** reuses the same job row.

## Connected or not

The runner writes a heartbeat every few seconds. `/review` shows "Runner connected" only if a heartbeat arrived in the last 90 seconds; otherwise it shows "Runner not connected" and flags any job stuck at its last recorded stage as not in progress.

## Provider (choose one explicitly)

No provider is selected by default; the runner refuses to start without `RUNNER_PROVIDER`.

| `RUNNER_PROVIDER` | Package to install on the runner host | Key | Cost |
| --- | --- | --- | --- |
| `claude` | `@anthropic-ai/claude-agent-sdk` | `ANTHROPIC_API_KEY` | Anthropic API usage, billed per token, separate from any Claude subscription |
| `codex` | `@openai/codex-sdk` | `OPENAI_API_KEY` | OpenAI API usage, billed separately from any ChatGPT subscription |

Both adapters (`runner/providers/`) were written against those SDKs' documented interfaces but have **not been run against a live API key**. Expect to confirm option names against the current SDK docs on first run.

## Start it

```
git clone https://github.com/<owner>/skin-observatory && cd skin-observatory
npm ci && npm i @anthropic-ai/claude-agent-sdk     # or @openai/codex-sdk
export SUPABASE_URL=...              SUPABASE_SERVICE_ROLE_KEY=...
export RUNNER_PROVIDER=claude        ANTHROPIC_API_KEY=...
export GITHUB_REPO=<owner>/skin-observatory
export GITHUB_TOKEN=...              # fine-grained, this repo only, Contents: read and write
export PRODUCTION_BRANCH=main
export VERCEL_TOKEN=... VERCEL_PROJECT_ID=... VERCEL_TEAM_ID=...   # recommended fallback to the webhook
npm run runner
```

Keep it alive with systemd, pm2 or a container restart policy. Put the variables in the service's secret store, not in a file in the repository.

## Security notes

- Notes are written by invited collaborators but are still untrusted input to an agent. The agent gets file tools only (no shell, no network in the Claude adapter; sandboxed workspace in the Codex adapter), and the runner independently rejects any diff outside the content area.
- The service-role key and the GitHub token exist only on the runner host and in Vercel's server environment. The GitHub token is passed per command and scrubbed from error text.
