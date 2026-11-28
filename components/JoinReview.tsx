'use client';
import { useEffect } from 'react';

// Opening a review link does not sign anyone in. It remembers the token, and the
// guest session starts when the person first clicks to leave a note.
export default function JoinReview({ token }: { token: string }) {
  useEffect(() => {
    try { localStorage.setItem('so_review_token', token); } catch {}
    window.location.replace('/');
  }, [token]);
  return <div className="msg">Opening the project…</div>;
}
