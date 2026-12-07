export const PAGES = [
  { slug: 'index', href: '/', label: 'Overview', title: 'Overview' },
  { slug: 'study', href: '/study', label: 'The study', title: 'The study, in plain language' },
  { slug: 'world-niger', href: '/world-niger', label: 'World & Niger', title: 'World and Niger findings' },
  { slug: 'in-her-words', href: '/in-her-words', label: 'In her words', title: 'The study, in her words' },
  { slug: 'story', href: '/story', label: 'The story', title: 'The story' },
  { slug: 'countries', href: '/countries', label: 'Countries', title: 'Countries and candidate towns' },
  { slug: 'casting', href: '/casting', label: 'Casting', title: 'Finding the young investigator' },
  { slug: 'plan', href: '/plan', label: 'Plan', title: 'Working calendar' },
  { slug: 'budget', href: '/budget', label: 'Budget', title: 'Budget scenarios and hours' },
  { slug: 'sources', href: '/sources', label: 'Sources', title: 'Evidence and references' },
] as const;
export type PageSlug = (typeof PAGES)[number]['slug'];
