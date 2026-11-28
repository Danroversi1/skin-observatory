import JoinReview from '@/components/JoinReview';

export const metadata = { title: 'Join the review · Skin Observatory', robots: { index: false, follow: false } };

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="review">
      <div className="wrap" style={{ maxWidth: 560 }}>
        <a href="/" className="brand">← Skin Observatory</a>
        <h1 style={{ marginTop: 16 }}>Join the review</h1>
        <JoinReview token={token} />
      </div>
    </main>
  );
}
