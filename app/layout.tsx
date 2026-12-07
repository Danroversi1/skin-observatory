import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Skin Observatory: A Young Investigator’s Journey',
  description:
    'Documentary development site: a 14-year-old in the Maghreb, sub-Saharan Africa or India learns to read research on global access to dermatologic care and explains it in her own words.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
