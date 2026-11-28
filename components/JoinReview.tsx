'use client';
import { useEffect, useState } from 'react';
import { getBrowserClient } from '@/lib/supabase/client';

export default function JoinReview({ token }: { token: string }) {
  const supabase = getBrowserClient();
  const [state, setState] = useState<'working' | 'done' | 'error'>('working');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!supabase) { setState('error'); setMessage('This deployment has no Supabase connection configured.'); return; }
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        const { error } = await supabase.auth.signInAnonymously();
        if (error) { setState('error'); setMessage('Couldn’t start a guest session. Ask the owner to check that guest sign-in is on.'); return; }
      }
      const { error } = await supabase.rpc('join_with_link', { p_token: token });
      if (error) { setState('error'); setMessage(error.message); return; }
      setState('done');
      window.setTimeout(() => { window.location.href = '/'; }, 1200);
    })();
  }, [supabase, token]);

  if (state === 'working') return <div className="msg">Setting you up…</div>;
  if (state === 'error') return <div className="msg err">{message}</div>;
  return (
    <>
      <div className="msg ok">You’re in. Select any text on the page to leave a note; you’ll be asked for a name the first time.</div>
      <p style={{ marginTop: 12 }}><a className="btn" href="/">Open the project</a> <a className="btn ghost" href="/review">See all notes</a></p>
    </>
  );
}
