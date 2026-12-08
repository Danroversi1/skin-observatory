import { readFileSync } from 'node:fs';
import path from 'node:path';
import Feedback from '@/components/Feedback';
import ScheduleBoard from '@/components/ScheduleBoard';
import SiteHeader from '@/components/SiteHeader';
import { PAGES, PARTNER_VIEW, type PageSlug } from '@/lib/pages';
import { SECTIONS } from '@/lib/sections';

// Each page body is HTML in content/pages/<slug>.html. Revisions edit those files.
export default function PageShell({ slug }: { slug: PageSlug }) {
  // The partner mirror shows a ballpark request in place of our budget.
  const file = PARTNER_VIEW && slug === 'budget' ? 'budget-partner' : slug;
  const html = readFileSync(path.join(process.cwd(), 'content', 'pages', `${file}.html`), 'utf8');
  const i = PAGES.findIndex((p) => p.slug === slug);
  const prev = PAGES[i - 1], next = PAGES[i + 1];
  return (
    <>
      <SiteHeader />
      <main id="project">
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </main>
      <nav className="wrap pager" aria-label="Pages">
        {prev ? <a href={prev.href}>← {prev.label}</a> : <span />}
        {next ? <a href={next.href}>{next.label} →</a> : <span />}
      </nav>
      <footer className="wrap footer"><span>Working concept · L’Oréal / Skin Observatory</span><span>Research-led storytelling, guided by a young reporter.</span></footer>
      {slug === 'plan' && <ScheduleBoard />}
      <Feedback sections={SECTIONS} ownerOnly={PARTNER_VIEW} />
    </>
  );
}
