// Pages with a `parent` are setting variants: they are reached from the switcher on
// the parent page and stay out of the top navigation.
// Partner view: a mirror of the site for production partners, without the Budget page,
// the review board. The notes box appears there only for the signed-in owner. Set NEXT_PUBLIC_PARTNER_VIEW=1 on that deployment.
export const PARTNER_VIEW = process.env.NEXT_PUBLIC_PARTNER_VIEW === '1';

const ALL_PAGES = [
  { slug: 'index', href: '/', label: 'Overview', title: 'Overview' },
  { slug: 'study', href: '/study', label: 'The study', title: 'The study, in plain language' },
  { slug: 'world', href: '/world', label: 'Countries & Dermatology', title: 'Countries & Dermatology: all twelve countries' },
  { slug: 'world-maghreb', href: '/world-maghreb', label: 'Countries & Dermatology: Maghreb', parent: 'world', title: 'Countries & Dermatology: the Maghreb' },
  { slug: 'world-africa', href: '/world-africa', label: 'Countries & Dermatology: Africa', title: 'Countries & Dermatology: six African countries', parent: 'world' },
  { slug: 'world-india', href: '/world-india', label: 'Countries & Dermatology: India', title: 'Countries & Dermatology: India and Banswara', parent: 'world' },
  { slug: 'countries', href: '/countries', label: 'Countries and Girl Education', title: 'Countries and candidate towns' },
  { slug: 'in-her-words', href: '/in-her-words', label: 'In her words', title: 'The study, in her words: all countries' },
  { slug: 'in-her-words-maghreb', href: '/in-her-words-maghreb', label: 'In her words: Maghreb', parent: 'in-her-words', title: 'The study, in her words: Asni' },
  { slug: 'in-her-words-africa', href: '/in-her-words-africa', label: 'In her words: Africa', title: 'The study, in her words: Africa', parent: 'in-her-words' },
  { slug: 'in-her-words-india', href: '/in-her-words-india', label: 'In her words: Banswara', title: 'The study, in her words: Banswara', parent: 'in-her-words' },
  { slug: 'story-maghreb', href: '/story-maghreb', label: 'The story', title: 'The story: Asni' },
  { slug: 'story-africa', href: '/story-africa', label: 'The story: Africa', title: 'The story: Africa', parent: 'story-maghreb' },
  { slug: 'story-india', href: '/story-india', label: 'The story: Banswara', title: 'The story: Banswara', parent: 'story-maghreb' },
  { slug: 'casting', href: '/casting', label: 'Casting', title: 'Finding the young investigator' },
  { slug: 'casting-maghreb', href: '/casting-maghreb', label: 'Casting: Maghreb', title: 'Casting options: the Maghreb', parent: 'casting' },
  { slug: 'casting-africa', href: '/casting-africa', label: 'Casting: Africa', title: 'Casting options: Africa', parent: 'casting' },
  { slug: 'casting-india', href: '/casting-india', label: 'Casting: India', title: 'Casting options: India', parent: 'casting' },
  { slug: 'directors', href: '/directors', label: 'Directors', title: 'Women documentary directors' },
    { slug: 'plan', href: '/plan', label: 'Plan', title: 'Working calendar' },
  { slug: 'spec', href: '/spec', label: 'Spec', title: 'Spec for production partners', partnerOnly: true },
  { slug: 'budget', href: '/budget', label: 'Budget', title: PARTNER_VIEW ? 'Budget: ballpark request' : 'Budget scenarios and hours' },
  { slug: 'sources', href: '/sources', label: 'Sources', title: 'Evidence and references' },
] as const;
export type PageSlug = (typeof ALL_PAGES)[number]['slug'];
export const PAGES = ALL_PAGES.filter((p) => PARTNER_VIEW || !('partnerOnly' in p));
