import { notFound } from 'next/navigation';
import PageShell from '@/components/PageShell';
import { PAGES, type PageSlug } from '@/lib/pages';

export const dynamicParams = false;
export function generateStaticParams() {
  return PAGES.filter((p) => p.slug !== 'index').map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES.find((p) => p.slug === slug);
  return { title: page ? `${page.title} · Skin Observatory` : 'Skin Observatory' };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!PAGES.some((p) => p.slug === slug)) notFound();
  return <PageShell slug={slug as PageSlug} />;
}
