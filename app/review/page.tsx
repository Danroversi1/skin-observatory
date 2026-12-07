import { notFound } from 'next/navigation';
import ReviewBoard from '@/components/ReviewBoard';
import { PARTNER_VIEW } from '@/lib/pages';

export const metadata = { title: 'Review · Skin Observatory' };

// Access is enforced by Row Level Security in the database: the board only
// ever receives rows the signed-in member is allowed to read.
export default function ReviewPage() {
  if (PARTNER_VIEW) notFound();
  return (
    <main className="review">
      <div className="wrap">
        <a href="/" className="brand">← Skin Observatory</a>
        <h1 style={{ marginTop: 16 }}>Notes &amp; revision queue</h1>
        <ReviewBoard />
      </div>
    </main>
  );
}
