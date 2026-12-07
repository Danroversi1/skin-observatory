import { notFound } from 'next/navigation';
import LoginForm from '@/components/LoginForm';
import { PARTNER_VIEW } from '@/lib/pages';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  if (PARTNER_VIEW) notFound();
  const { error, next } = await searchParams;
  return (
    <main className="login">
      <a href="/" className="brand">← Skin Observatory</a>
      <h1 style={{ fontSize: '2.2rem' }}>Collaborator sign-in</h1>
      <p>Enter your email and we’ll send a one-time sign-in link. Your notes will show your name, not your email. Commenting is limited to invited collaborators.</p>
      {error && <div className="msg err">That sign-in link didn’t work or has expired. Request a new one.</div>}
      <LoginForm next={next ?? '/'} />
    </main>
  );
}
