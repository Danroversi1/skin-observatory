import { notFound } from 'next/navigation';
import JoinReview from '@/components/JoinReview';
import { PARTNER_VIEW } from '@/lib/pages';

export const metadata = { title: 'Skin Observatory', robots: { index: false, follow: false } };

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  if (PARTNER_VIEW) notFound();
  const { token } = await params;
  return (
    <main className="review">
      <div className="wrap" style={{ maxWidth: 560 }}>
        <a href="/" className="brand">← Skin Observatory</a>
        <h1 style={{ marginTop: 16 }}>Skin Observatory</h1>
        <JoinReview token={token} />
      </div>
    </main>
  );
}
