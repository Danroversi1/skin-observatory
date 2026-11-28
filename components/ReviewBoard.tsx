'use client';
import { useCallback, useEffect, useState } from 'react';
import { getBrowserClient } from '@/lib/supabase/client';
import { MAX_COMMENT, RUNNER_FRESH_MS, STATUSES, statusLabel, type Comment, type Heartbeat, type Job, type Role } from '@/lib/types';
import { SECTIONS } from '@/lib/sections';

const ago = (iso: string, now: number) => {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
};
const ACTIVE = ['queued', 'preparing', 'editing', 'building', 'publishing'];
const IN_WORK = ['preparing', 'editing', 'building', 'publishing'];
const sectionLabel = (id: string) => SECTIONS.find((s) => s.id === id)?.label ?? id;

export default function ReviewBoard() {
  const supabase = getBrowserClient();
  const [role, setRole] = useState<Role | 'signed-out' | 'no-access' | 'loading'>('loading');
  const [comments, setComments] = useState<Comment[]>([]);
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const [beats, setBeats] = useState<Heartbeat[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [uid, setUid] = useState('');
  const [editing, setEditing] = useState<{ id: string; body: string; section: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState('');
  const [link, setLink] = useState<string | null>(null);
  const [linkNote, setLinkNote] = useState('');
  const [invite, setInvite] = useState({ email: '', role: 'commenter' as Role, note: '' });

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const [c, j, h] = await Promise.all([
      supabase.from('comments').select('id,author_id,author_name,section,body,selected_text,status,created_at,updated_at').order('created_at', { ascending: false }),
      supabase.from('revision_jobs').select('id,comment_id,status,progress,message,error,attempts,max_attempts,claimed_by,commit_sha,deployment_url,updated_at,completed_at'),
      supabase.from('runner_heartbeats').select('runner_id,provider,last_seen_at'),
    ]);
    const failed = c.error ?? j.error ?? h.error;
    if (failed) return setError(`Couldn’t load the queue: ${failed.message}`);
    setError('');
    setComments((c.data ?? []) as Comment[]);
    setJobs(Object.fromEntries(((j.data ?? []) as Job[]).map((x) => [x.comment_id, x])));
    setBeats((h.data ?? []) as Heartbeat[]);
    setLoadedAt(Date.now());
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return setRole('signed-out');
      setUid(data.user.id);
      const { data: r } = await supabase.rpc('claim_invite');
      setRole((r as Role | null) ?? 'no-access');
      if (r) refresh();
    })();
  }, [supabase, refresh]);

  // Realtime pushes changes; the 10s poll is the fallback if the socket drops.
  useEffect(() => {
    if (!supabase || role === 'loading' || role === 'signed-out' || role === 'no-access') return;
    const channel = supabase.channel('review')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'revision_jobs' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'runner_heartbeats' }, refresh)
      .subscribe();
    const poll = setInterval(refresh, 10_000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { supabase.removeChannel(channel); clearInterval(poll); clearInterval(tick); };
  }, [supabase, role, refresh]);

  async function act(fn: 'approve_comment' | 'dismiss_comment' | 'retry_job', id: string) {
    if (!supabase) return;
    setBusy(id);
    const args = fn === 'retry_job' ? { p_job_id: id } : { p_comment_id: id };
    const { error } = await supabase.rpc(fn, args);
    if (error) setError(error.message);
    await refresh();
    setBusy('');
  }
  async function saveEdit() {
    if (!supabase || !editing) return;
    setBusy(editing.id);
    const { error } = await supabase.rpc('edit_comment', { p_comment_id: editing.id, p_body: editing.body, p_section: editing.section });
    if (error) setError(error.message);
    else { setError(''); setEditing(null); }
    await refresh();
    setBusy('');
  }
  async function remove(id: string) {
    if (!supabase) return;
    setBusy(id);
    const { error } = await supabase.rpc('delete_comment', { p_comment_id: id });
    if (error) setError(error.message);
    else setError('');
    setConfirmDelete('');
    await refresh();
    setBusy('');
  }
  const loadLink = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from('review_links').select('token').eq('active', true).maybeSingle();
    setLink(data?.token ?? null);
  }, [supabase]);
  useEffect(() => { if (role === 'owner') loadLink(); }, [role, loadLink]);
  const linkUrl = link ? `${typeof window === 'undefined' ? '' : window.location.origin}/join/${link}` : '';
  async function makeLink() {
    if (!supabase) return;
    if (link && !window.confirm('Make a new link? The current link stops working and everyone who joined with it will need the new one.')) return;
    const { error } = await supabase.rpc('create_review_link');
    setLinkNote(error ? error.message : '');
    await loadLink();
  }
  async function turnOffLink() {
    if (!supabase || !window.confirm('Turn off the review link? Everyone who joined with it loses access.')) return;
    const { error } = await supabase.rpc('revoke_review_link');
    setLinkNote(error ? error.message : 'The review link is off.');
    await loadLink();
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(linkUrl); setLinkNote('Link copied.'); } catch { setLinkNote('Select the link and copy it.'); }
  }
  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.rpc('invite_member', { p_email: invite.email, p_role: invite.role });
    setInvite((v) => ({ ...v, email: error ? v.email : '', note: error ? error.message : `${v.email} can now sign in as ${v.role}.` }));
  }

  if (!supabase) return <div className="msg err">The review board is unavailable: this deployment has no Supabase connection configured.</div>;
  if (role === 'loading') return <div className="msg">Checking your access…</div>;
  if (role === 'signed-out') return <><div className="msg">Sign in to see project notes.</div><p style={{ marginTop: 12 }}><a className="btn" href="/login?next=/review">Sign in</a></p></>;
  if (role === 'no-access') return <div className="msg err">Your account hasn’t been given access to this project. Ask the project owner for an invitation.</div>;

  const isOwner = role === 'owner';
  const live = beats.filter((b) => now - new Date(b.last_seen_at).getTime() < RUNNER_FRESH_MS);
  const waiting = Object.values(jobs).filter((j) => ACTIVE.includes(j.status)).length;
  const totals = STATUSES.map((s) => [s, comments.filter((c) => c.status === s).length] as const);

  return (
    <>
      <div className={`runner ${live.length ? 'on' : ''}`}>
        {live.length ? (
          <>Runner connected ({live.map((b) => `${b.runner_id}, ${b.provider}`).join('; ')}). Last check-in {ago(live[0].last_seen_at, now)}.</>
        ) : (
          <>
            <strong>Revisions run in working sessions with Claude.</strong>{' '}
            {waiting > 0
              ? `${waiting} approved ${waiting === 1 ? 'note is' : 'notes are'} queued and will be worked on in the next session. Nothing is being edited right now.`
              : 'Nothing is queued. Approved notes wait here until the next session.'}
          </>
        )}
      </div>

      <div className="totals">
        <span className="chip">All<b>{comments.length}</b></span>
        {totals.map(([s, n]) => <span className="chip" key={s}>{statusLabel(s)}<b>{n}</b></span>)}
      </div>
      <p className="jobline">
        {loadedAt ? `Updated ${ago(new Date(loadedAt).toISOString(), now)}; refreshes automatically.` : 'Loading…'} You are signed in as {role}.
      </p>
      {error && <div className="msg err" style={{ margin: '12px 0' }}>{error}</div>}

      <div style={{ marginTop: 24 }}>
        {loadedAt && comments.length === 0 && <div className="msg">No notes yet. Select text on the site to leave the first one.</div>}
        {comments.map((c) => {
          const job = jobs[c.id];
          const stalled = job && ACTIVE.includes(job.status) && live.length === 0;
          const mine = c.author_id === uid && c.status === 'pending';
          const canEdit = (isOwner && !IN_WORK.includes(c.status) && c.status !== 'resolved') || mine;
          const canDelete = (isOwner && !IN_WORK.includes(c.status)) || mine;
          const isEditing = editing?.id === c.id;
          return (
            <article className="item" key={c.id}>
              <div className="meta">
                <span className={`status ${c.status}`}>{statusLabel(c.status)}</span>
                <span>{sectionLabel(c.section)}</span><span>{c.author_name}</span><span>{new Date(c.created_at).toLocaleString()}</span>
              </div>
              {c.selected_text && <blockquote>{c.selected_text}</blockquote>}
              {!isEditing && <div style={{ whiteSpace: 'pre-wrap' }}>{c.body}</div>}
              {isEditing && editing && (
                <div style={{ display: 'grid', gap: 10 }}>
                  <div className="field">
                    <label htmlFor={`sec-${c.id}`}>Section</label>
                    <select id={`sec-${c.id}`} value={editing.section} onChange={(e) => setEditing({ ...editing, section: e.target.value })}>
                      {!SECTIONS.some((s) => s.id === editing.section) && <option value={editing.section}>{editing.section}</option>}
                      {SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor={`body-${c.id}`}>Comment</label>
                    <textarea id={`body-${c.id}`} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
                    <div className={`count ${editing.body.length > MAX_COMMENT ? 'over' : ''}`}>{editing.body.length} / {MAX_COMMENT}</div>
                  </div>
                  <div className="actions" style={{ marginTop: 0 }}>
                    <button className="btn" disabled={busy === c.id || !editing.body.trim() || editing.body.length > MAX_COMMENT} onClick={saveEdit}>Save changes</button>
                    <button className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </div>
              )}

              {job && (
                <div style={{ marginTop: 12 }}>
                  <div className="progress"><div style={{ width: `${job.progress}%` }} /></div>
                  <div className="jobline">
                    Stage: {statusLabel(job.status)} · {job.progress}% · attempt {job.attempts} of {job.max_attempts} · last update {ago(job.updated_at, now)}
                    {job.commit_sha && <> · commit {job.commit_sha.slice(0, 7)}</>}
                  </div>
                  {stalled && <div className="jobline">Waiting for the next working session; not being edited right now.</div>}
                  {!stalled && job.message && !job.error && <div className="jobline">{job.message}</div>}
                  {job.error && <div className="jobline err">{job.error}</div>}
                  {job.status === 'resolved' && job.deployment_url && (
                    <div className="jobline">Published: <a href={job.deployment_url} target="_blank" rel="noreferrer">{job.deployment_url}</a></div>
                  )}
                </div>
              )}

              {!isEditing && (
                <div className="actions">
                  {isOwner && c.status === 'pending' && (
                    <>
                      <button className="btn" disabled={busy === c.id} onClick={() => act('approve_comment', c.id)}>Approve &amp; queue</button>
                      <button className="btn ghost" disabled={busy === c.id} onClick={() => act('dismiss_comment', c.id)}>Dismiss</button>
                    </>
                  )}
                  {isOwner && job && (job.status === 'failed' || job.status === 'action_required') && (
                    <button className="btn coral" disabled={busy === job.id} onClick={() => act('retry_job', job.id)}>Retry</button>
                  )}
                  {canEdit && confirmDelete !== c.id && (
                    <button className="btn ghost" onClick={() => { setEditing({ id: c.id, body: c.body, section: c.section }); setConfirmDelete(''); }}>Edit</button>
                  )}
                  {canDelete && confirmDelete !== c.id && (
                    <button className="btn ghost" onClick={() => setConfirmDelete(c.id)}>Delete</button>
                  )}
                  {confirmDelete === c.id && (
                    <>
                      <span className="jobline err" style={{ alignSelf: 'center' }}>
                        Delete this note{job ? ' and its revision record' : ''} permanently? This can’t be undone.
                      </span>
                      <button className="btn coral" disabled={busy === c.id} onClick={() => remove(c.id)}>Delete permanently</button>
                      <button className="btn ghost" onClick={() => setConfirmDelete('')}>Keep</button>
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {isOwner && (
        <div className="item" style={{ marginTop: 32, display: 'grid', gap: 12 }}>
          <h3>Review link</h3>
          <p style={{ margin: 0 }}>Anyone with the link can read every note and leave their own, using a name, no email. Their notes still wait for your approval.</p>
          {link ? (
            <>
              <input readOnly value={linkUrl} onFocus={(e) => e.currentTarget.select()} aria-label="Review link" />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn" onClick={copyLink}>Copy link</button>
                <button type="button" className="btn ghost" onClick={makeLink}>Make a new link</button>
                <button type="button" className="btn ghost" onClick={turnOffLink}>Turn off</button>
              </div>
            </>
          ) : (
            <div><button type="button" className="btn" onClick={makeLink}>Create review link</button></div>
          )}
          {linkNote && <div className="msg">{linkNote}</div>}
        </div>
      )}

      {isOwner && (
        <form onSubmit={sendInvite} className="item" style={{ marginTop: 32, display: 'grid', gap: 12 }}>
          <h3>Give a collaborator access</h3>
          <div className="field"><label htmlFor="inv-email">Email</label>
            <input id="inv-email" type="email" required value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value, note: '' })} /></div>
          <div className="field"><label htmlFor="inv-role">Role</label>
            <select id="inv-role" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as Role })}>
              <option value="commenter">Commenter (submit and read notes)</option>
              <option value="editor">Editor (submit and read notes)</option>
              <option value="owner">Owner (approve, dismiss, retry, invite)</option>
            </select></div>
          <div><button className="btn">Grant access</button></div>
          {invite.note && <div className="msg">{invite.note}</div>}
        </form>
      )}
    </>
  );
}
