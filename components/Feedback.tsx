'use client';
import { useEffect, useRef, useState } from 'react';
import { getBrowserClient } from '@/lib/supabase/client';
import { MAX_COMMENT, MAX_SELECTION, type Role } from '@/lib/types';

type Access = 'loading' | 'unconfigured' | 'signed-out' | 'no-access' | Role;

export default function Feedback({ sections }: { sections: string[] }) {
  const supabase = getBrowserClient();
  const [pill, setPill] = useState<{ x: number; y: number; text: string; section: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [quote, setQuote] = useState('');
  const [section, setSection] = useState(sections[0]);
  const [body, setBody] = useState('');
  const [access, setAccess] = useState<Access>(supabase ? 'loading' : 'unconfigured');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    async function load() {
      const { data } = await supabase!.auth.getUser();
      if (!alive) return;
      if (!data.user) return setAccess('signed-out');
      setEmail(data.user.email ?? '');
      // Picks up an invitation issued after this person first signed in.
      const { data: role } = await supabase!.rpc('claim_invite');
      if (alive) setAccess((role as Role | null) ?? 'no-access');
    }
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => load());
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [supabase]);

  useEffect(() => {
    function onUp(e: MouseEvent | TouchEvent) {
      if (panel.current?.contains(e.target as Node)) return;
      if ((e.target as HTMLElement).closest?.('.fb-pill')) return;
      setTimeout(() => {
        const sel = window.getSelection();
        const text = sel?.toString().replace(/\s+/g, ' ').trim() ?? '';
        if (!sel || sel.rangeCount === 0 || text.length < 2) return setPill(null);
        const range = sel.getRangeAt(0);
        const node = range.commonAncestorContainer;
        const el = (node.nodeType === 1 ? (node as Element) : node.parentElement)?.closest('[data-section]')
          ?? (range.startContainer.parentElement?.closest('[data-section]') ?? null);
        if (!el) return setPill(null);
        const rect = range.getBoundingClientRect();
        setPill({
          x: rect.left + rect.width / 2 + window.scrollX,
          y: rect.top + window.scrollY - 8,
          text: text.slice(0, MAX_SELECTION),
          section: el.getAttribute('data-section') ?? sections[0],
        });
      }, 0);
    }
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchend', onUp);
    return () => { document.removeEventListener('mouseup', onUp); document.removeEventListener('touchend', onUp); };
  }, [sections]);

  function openPanel(text = '', sec?: string) {
    setQuote(text);
    if (sec) setSection(sec);
    setState('idle');
    setError('');
    setOpen(true);
    setPill(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setState('saving');
    setError('');
    // author_id, author_name and status are set by the database, not the browser.
    const { error } = await supabase.from('comments').insert({
      section, body: body.trim(), selected_text: quote || null, author_name: email || 'collaborator',
    });
    if (error) {
      setError(error.code === '42501' ? 'You don’t have access to comment on this project.' : error.message);
      setState('idle');
    } else {
      setState("saved");
      setBody('');
      setQuote('');
    }
  }

  const canComment = access === 'owner' || access === 'editor' || access === 'commenter';
  const over = body.length > MAX_COMMENT;

  return (
    <>
      {pill && !open && (
        <button className="fb-pill" style={{ left: pill.x, top: pill.y }} onClick={() => openPanel(pill.text, pill.section)}>
          Comment on this
        </button>
      )}
      {!open && <button className="fb-fab" onClick={() => openPanel()}>Feedback</button>}
      {open && (
        <aside className="fb-panel" ref={panel} aria-label="Feedback">
          <h3>Leave a note <button className="x" onClick={() => setOpen(false)} aria-label="Close">×</button></h3>

          {access === 'unconfigured' && <div className="msg err">Comments are unavailable: this deployment has no Supabase connection configured.</div>}
          {access === 'loading' && <div className="msg">Checking your access…</div>}
          {access === 'signed-out' && (
            <>
              <div className="msg">Sign in to comment. Commenting is limited to invited collaborators.</div>
              <a className="btn" href="/login">Sign in</a>
            </>
          )}
          {access === 'no-access' && (
            <div className="msg err">You’re signed in as {email}, but this address hasn’t been given access to the project. Ask the project owner for an invitation.</div>
          )}

          {quote && <blockquote>{quote}</blockquote>}

          {canComment && state === 'saved' && (
            <>
              <div className="msg ok">{access === 'owner' ? 'Note saved and queued for revision.' : 'Note saved. It’s pending review by the project owner.'}</div>
              <button className="btn ghost" onClick={() => setState('idle')}>Write another</button>
            </>
          )}
          {canComment && state !== 'saved' && (
            <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
              <div className="field">
                <label htmlFor="fb-section">Section</label>
                <select id="fb-section" value={section} onChange={(e) => setSection(e.target.value)}>
                  {sections.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="fb-body">Comment</label>
                <textarea id="fb-body" value={body} onChange={(e) => setBody(e.target.value)} required />
                <div className={`count ${over ? 'over' : ''}`}>{body.length} / {MAX_COMMENT}</div>
              </div>
              {error && <div className="msg err">{error}</div>}
              <button className="btn" disabled={state === 'saving' || over || !body.trim()}>
                {state === 'saving' ? 'Saving…' : 'Submit note'}
              </button>
              <div className="count">Signed in as {email} · {access}</div>
            </form>
          )}
        </aside>
      )}
    </>
  );
}
