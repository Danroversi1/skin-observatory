'use client';
import { useState } from 'react';
import { getBrowserClient } from '@/lib/supabase/client';

export default function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const supabase = getBrowserClient();

  if (!supabase) {
    return <div className="msg err">Sign-in isn’t available: this deployment has no Supabase connection configured.</div>;
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setError('');
    document.cookie = `so_next=${encodeURIComponent(next)}; path=/; max-age=3600; samesite=lax; secure`;
    const { error } = await supabase!.auth.signInWithOtp({
      email: email.trim(),
      // The redirect is the bare callback address, with no query string, so it matches
      // Supabase's allow list exactly; where to land afterwards travels in a cookie.
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setError(error.message);
      setState('idle');
    } else setState('sent');
  }
  if (state === 'sent') return <div className="msg ok">Check {email} for your sign-in link.</div>;
  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      {error && <div className="msg err">{error}</div>}
      <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}</button>
    </form>
  );
}
