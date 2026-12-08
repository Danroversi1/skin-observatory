'use client';
import { useEffect, useRef, useState } from 'react';
import { getBrowserClient } from '@/lib/supabase/client';
import { MAX_COMMENT, MAX_SELECTION, type Role } from '@/lib/types';
import { sectionFor } from '@/lib/sections';

type Access = 'loading' | 'unconfigured' | 'signed-out' | 'no-access' | Role;

// ownerOnly: on the partner mirror the box exists for the project owner alone;
// everyone else sees nothing at all, not even a sign-in prompt.
export default function Feedback({ sections, ownerOnly = false }: { sections: readonly { id: string; label: string }[]; ownerOnly?: boolean }) {
  const supabase = getBrowserClient();
  const [pill, setPill] = useState<{ x: number; y: number; text: string; section: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [quote, setQuote] = useState('');
  const [section, setSection] = useState<string>(sections[0].id);
  const [body, setBody] = useState('');
  const [access, setAccess] = useState<Access>(supabase ? 'loading' : 'unconfigured');
  const [email, setEmail] = useState('');
  const [name, setName] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [nameError, setNameError] = useState('');
  const [editingName, setEditingName] = useState(false);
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
      if (role) {
        const { data: n } = await supabase!.rpc('my_display_name');
        if (alive) setName((n as string | null) || null);
      }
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
        const node = range.startContainer;
        const el = node.nodeType === 1 ? (node as Element) : node.parentElement;
        if (!el?.closest('#project')) return setPill(null);
        const rect = range.getBoundingClientRect();
        setPill({
          x: rect.left + rect.width / 2 + window.scrollX,
          y: rect.top + window.scrollY - 8,
          text: text.slice(0, MAX_SELECTION),
          section: sectionFor(el),
        });
      }, 0);
    }
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchend', onUp);
    return () => { document.removeEventListener('mouseup', onUp); document.removeEventListener('touchend', onUp); };
  }, [sections]);

  const [guestError, setGuestError] = useState('');

  // A review link only stores its token; the guest session starts here, on the first click.
  async function joinAsGuest() {
    if (!supabase) return;
    let token: string | null = null;
    try { token = localStorage.getItem('so_review_token'); } catch {}
    if (!token) return;
    setGuestError('');
    setAccess('loading');
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) { setAccess('signed-out'); return setGuestError('Couldn’t start a guest session. Ask the owner to check that guest sign-in is on.'); }
    }
    const { data: role, error } = await supabase.rpc('join_with_link', { p_token: token });
    if (error) {
      try { localStorage.removeItem('so_review_token'); } catch {}
      setAccess('signed-out');
      return setGuestError(error.message);
    }
    try { localStorage.removeItem('so_review_token'); } catch {}
    const { data: n } = await supabase.rpc('my_display_name');
    setName((n as string | null) || null);
    setAccess(role as Role);
  }

  function openPanel(text = '', sec?: string) {
    setQuote(text);
    if (sec) setSection(sec);
    setState('idle');
    setError('');
    setOpen(true);
    setPill(null);
    if (access === 'signed-out') joinAsGuest();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setState('saving');
    setError('');
    // author_id, author_name and status are set by the database, not the browser.
    const { error } = await supabase.from('comments').insert({
      section, body: body.trim(), selected_text: quote || null, author_name: name || 'collaborator',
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

  const isMember = access === 'owner' || access === 'editor' || access === 'commenter';
  const needName = isMember && (!name || editingName);
  const canComment = isMember && !needName;

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setNameError('');
    const { data, error } = await supabase.rpc('set_display_name', { p_name: nameInput });
    if (error) return setNameError(error.message);
    setName(data as string);
    setEditingName(false);
  }
  const over = body.length > MAX_COMMENT;
  if (ownerOnly && access !== 'owner') return null;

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
              {guestError && <div className="msg err">{guestError}</div>}
              <div className="msg">Sign in to comment. Commenting is limited to invited collaborators.</div>
              <a className="btn" href="/login">Sign in</a>
            </>
          )}
          {access === 'no-access' && (
            <div className="msg err">{email ? `You’re signed in as ${email}, but this address hasn’t been given access to the project. Ask the project owner for an invitation.` : 'This browser isn’t connected to the project. Open the review link you were sent.'}</div>
          )}

          {needName && (
            <form onSubmit={saveName} style={{ display: 'grid', gap: 12 }}>
              <div className="msg">{name ? 'Change the name shown on your notes.' : 'What name should appear on your notes? Your email stays private.'}</div>
              <div className="field">
                <label htmlFor="fb-name">Your name</label>
                <input id="fb-name" value={nameInput} onChange={(e) => setNameInput(e.target.value)} maxLength={60} required autoComplete="name" />
              </div>
              {nameError && <div className="msg err">{nameError}</div>}
              <button className="btn" disabled={nameInput.trim().length < 2}>Save name</button>
              {editingName && <button type="button" className="btn ghost" onClick={() => setEditingName(false)}>Cancel</button>}
            </form>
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
                  {sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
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
              <div className="count">Signed in as {name} · {access} · <a href="#" onClick={(e) => { e.preventDefault(); setNameInput(name ?? ''); setEditingName(true); }}>change name</a></div>
            </form>
          )}
        </aside>
      )}
    </>
  );
}
