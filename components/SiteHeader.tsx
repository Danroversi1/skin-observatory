'use client';
import { usePathname } from 'next/navigation';
import { PAGES } from '@/lib/pages';

export default function SiteHeader() {
  const path = usePathname() || '/';
  return (
    <header className="wrap topbar">
      <a className="brand" href="/" aria-label="Skin Observatory project home"><span className="brandmark"></span> L’Oréal × Skin Observatory</a>
      <nav aria-label="Main navigation">
        {PAGES.map((p) => (
          <a key={p.slug} href={p.href} aria-current={path === p.href ? 'page' : undefined}>{p.label}</a>
        ))}
        <a href="/review">Review</a>
      </nav>
    </header>
  );
}
