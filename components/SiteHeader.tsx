'use client';
import { usePathname } from 'next/navigation';
import { PAGES } from '@/lib/pages';

export default function SiteHeader() {
  const path = usePathname() || '/';
  return (
    <header className="wrap topbar">
      <a className="brand" href="/" aria-label="Skin Observatory project home"><span className="brandmark"></span> L’Oréal × Skin Observatory</a>
      <nav aria-label="Main navigation">
        {PAGES.filter((p) => !('parent' in p)).map((p) => {
          const current = path === p.href || PAGES.some((c) => 'parent' in c && c.parent === p.slug && path === c.href);
          return <a key={p.slug} href={p.href} aria-current={current ? 'page' : undefined}>{p.label}</a>;
        })}
      </nav>
    </header>
  );
}
