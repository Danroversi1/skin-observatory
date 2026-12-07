// Pages with a `parent` are setting variants: they are reached from the switcher on
// the parent page and stay out of the top navigation.
// Partner view: a mirror of the site for production partners, without the Budget page,
// the notes tool or the review board. Set NEXT_PUBLIC_PARTNER_VIEW=1 on that deployment.
export const PARTNER_VIEW = process.env.NEXT_PUBLIC_PARTNER_VIEW === '1';

const ALL_PAGES = [
  { slug: 'index', href: '/', label: 'Overview', title: 'Overview' },
  { slug: 'study', href: '/study', label: 'The study', title: 'The study, in plain language' },
  { slug: 'world-niger', href: '/world-niger', label: 'World & ______', title: 'World and Niger findings' },
  { slug: 'world-india', href: '/world-india', label: 'World & India', title: 'World and India findings: Banswara', parent: 'world-niger' },
  { slug: 'world-morocco', href: '/world-morocco', label: 'World & Morocco', title: 'World and Morocco findings: Asni', parent: 'world-niger' },
  { slug: 'in-her-words', href: '/in-her-words', label: 'In her words', title: 'The study, in her words' },
  { slug: 'in-her-words-india', href: '/in-her-words-india', label: 'In her words: Banswara', title: 'The study, in her words: Banswara', parent: 'in-her-words' },
  { slug: 'in-her-words-morocco', href: '/in-her-words-morocco', label: 'In her words: Asni', title: 'The study, in her words: Asni', parent: 'in-her-words' },
  { slug: 'story', href: '/story', label: 'The story', title: 'The story' },
  { slug: 'story-india', href: '/story-india', label: 'The story: Banswara', title: 'The story: Banswara', parent: 'story' },
  { slug: 'story-morocco', href: '/story-morocco', label: 'The story: Asni', title: 'The story: Asni', parent: 'story' },
  { slug: 'countries', href: '/countries', label: 'Countries', title: 'Countries and candidate towns' },
  { slug: 'casting', href: '/casting', label: 'Casting', title: 'Finding the young investigator' },
  { slug: 'casting-africa', href: '/casting-africa', label: 'Casting: Africa', title: 'Casting options: Africa', parent: 'casting' },
  { slug: 'casting-india', href: '/casting-india', label: 'Casting: India', title: 'Casting options: India', parent: 'casting' },
  { slug: 'casting-morocco', href: '/casting-morocco', label: 'Casting: Morocco', title: 'Casting options: Morocco', parent: 'casting' },
  { slug: 'plan', href: '/plan', label: 'Plan', title: 'Working calendar' },
  { slug: 'budget', href: '/budget', label: 'Budget', title: 'Budget scenarios and hours' },
  { slug: 'sources', href: '/sources', label: 'Sources', title: 'Evidence and references' },
] as const;
export type PageSlug = (typeof ALL_PAGES)[number]['slug'];
export const PAGES = ALL_PAGES.filter((p) => !(PARTNER_VIEW && p.slug === 'budget'));
