import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

// Vercel deployment webhook. A job (and its comment) becomes "resolved" only
// here or in the runner's own Vercel check: when Vercel reports that the
// production deployment for the job's commit succeeded.
export async function POST(request: NextRequest) {
  const secret = process.env.VERCEL_WEBHOOK_SECRET;
  const admin = getAdminClient();
  if (!secret || !admin) {
    return NextResponse.json({ error: 'Webhook receiver is not configured' }, { status: 503 });
  }

  const raw = await request.text();
  const given = request.headers.get('x-vercel-signature') ?? '';
  const expected = crypto.createHmac('sha1', secret).update(raw).digest('hex');
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let event: any;
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Bad payload' }, { status: 400 }); }
  const type: string = event?.type ?? '';
  const p = event?.payload ?? {};
  const sha: string | undefined = p.deployment?.meta?.githubCommitSha;
  const projectId = process.env.VERCEL_PROJECT_ID;

  const relevant =
    ['deployment.succeeded', 'deployment.error', 'deployment.canceled'].includes(type) &&
    p.target === 'production' && Boolean(sha) && (!projectId || p.project?.id === projectId);
  if (!relevant || !event.id) return NextResponse.json({ ok: true, ignored: true });

  // Duplicate deliveries: the first insert wins, later ones stop here.
  const { error: dup } = await admin.from('webhook_events').insert({ id: String(event.id), type });
  if (dup) {
    if (dup.code === '23505') return NextResponse.json({ ok: true, duplicate: true });
    return NextResponse.json({ error: 'Could not record event' }, { status: 500 });
  }

  const deploymentUrl = process.env.NEXT_PUBLIC_SITE_URL || (p.deployment?.url ? `https://${p.deployment.url}` : null);
  const update =
    type === 'deployment.succeeded'
      ? { status: 'resolved', progress: 100, message: 'Production deployment confirmed by Vercel', error: null,
          deployment_id: p.deployment?.id ?? null, deployment_url: deploymentUrl,
          completed_at: new Date().toISOString(), claimed_by: null, lease_expires_at: null }
      : { status: 'failed', deployment_id: p.deployment?.id ?? null, claimed_by: null, lease_expires_at: null,
          error: `Vercel reported "${type}" for commit ${sha!.slice(0, 7)}. The previous production deployment is still live. The commit is on the production branch, so Retry will re-check the deployment rather than edit again.` };

  // Only a job that is waiting on exactly this commit can change state.
  const { error } = await admin.from('revision_jobs').update(update).eq('commit_sha', sha!).eq('status', 'publishing');
  if (error) {
    await admin.from('webhook_events').delete().eq('id', String(event.id)); // let Vercel's retry through
    return NextResponse.json({ error: 'Could not update job' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
