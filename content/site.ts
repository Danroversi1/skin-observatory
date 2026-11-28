// All editorial content lives here so revision jobs have one obvious place to edit.
// Items marked `awaitingSource` could not be ported because the original
// ChatGPT Sites source was not available during the migration. Replace them
// from the original source; do not write them from memory.

export type Section = { id: string; label: string };

export const sections: Section[] = [
  { id: 'premise', label: 'Premise' },
  { id: 'research', label: 'Research framing' },
  { id: 'methods', label: 'Methods & findings' },
  { id: 'story', label: 'Story map' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'referrals', label: 'Referral channels' },
  { id: 'journalists', label: 'Journalist leads' },
  { id: 'caveats', label: 'School year & travel' },
  { id: 'budget', label: 'Budget' },
  { id: 'sources', label: 'Sources' },
];

export const premise = {
  kicker: 'L’Oréal / Skin Observatory · Documentary development',
  title: 'Skin Observatory: A Young Investigator’s Journey',
  lede:
    'A curious, academically engaged 14-year-old girl in Niger learns how to understand research on global access to dermatologic care, and explains it in her own words.',
  body: [
    'The film follows her discovery process rather than an expert’s argument. She begins with the study and its Data Explorer, then asks her teacher to help her interpret what she is looking at.',
    'From there she speaks with a local pediatrician or other health professional, may speak with a relevant local official, meets the scientists if that is safe and feasible, and listens to community members who freely choose to participate.',
    'Remote interviews and local production are the fallback when travel is not approved.',
  ],
};

export const storySteps = [
  { n: '01', title: 'The study', text: 'She starts with the published study and its Data Explorer.' },
  { n: '02', title: 'Her teacher', text: 'She asks her teacher to help interpret the research.' },
  { n: '03', title: 'A health professional', text: 'She speaks with a local pediatrician or other health professional.' },
  { n: '04', title: 'A local official', text: 'She may speak with a relevant local official.' },
  { n: '05', title: 'The scientists', text: 'She meets the scientists, if safe and feasible; remotely otherwise.' },
  { n: '06', title: 'The community', text: 'She listens to community members who freely choose to participate.' },
];

export const methods = {
  facts: [
    { value: '47', label: 'questions in the key-informant survey' },
    { value: '197', label: 'countries and geographic areas it was distributed across' },
    { value: '158', label: 'of those returned responses' },
  ],
  note:
    'The Skin Observatory study is a key-informant survey. It is not patient testimony, and nothing here should be read as a description of any individual’s experience of care.',
  comparison: {
    title: 'The public Niger–Australia comparison',
    rows: [
      { label: 'Population', niger: 'about 27 million', australia: 'about 27 million' },
      { label: 'Dermatologists reported', niger: '18', australia: 'more than 600' },
      {
        label: 'Approximate density (derived)',
        niger: 'roughly 0.07 per 100,000 people',
        australia: 'roughly 2.2 or more per 100,000 people',
      },
    ],
    derivedNote:
      'Density figures are approximate. They are derived on this site from the rounded public values above, not reported by the study.',
  },
  openQuestion: {
    title: 'Open reporting question: 18 or 16?',
    text:
      'The Observatory reports 18 dermatologists in Niger. A separate 2026 study reports 16 certified dermatologists, 10 of them in Niamey. The two counts need reconciliation (definitions, dates and certification status may differ). This site does not treat either source as wrong.',
  },
  limit:
    'No statement about local access on this site should go further than the data can support.',
};

export const referrals = [
  'Lycée Mariama',
  'Lycée Issa Korombé',
  'MUN-Wadara',
  'Club UNESCO de Jeunes Filles de Diffa',
  'U-Report Niger',
  'UNICEF Niger',
];

export const journalists = ['Mariam Adey', 'Amma Moussa', 'Samira Amadou Rouafi'];

export const leadNotice =
  'Unverified leads. These names are referral and research leads only. None is a confirmed participant, partner or endorsement. Current activity and availability must be verified before any claim is made.';

export const timeline = {
  start: 'November 30, 2026',
  end: 'April 30, 2027',
  deliverable:
    'The April deliverable is an internal rough cut plus a book proposal and sample chapter. A finished 90-minute feature is not part of this schedule; it needs a separately approved finishing schedule.',
};

export const budget = {
  total: 850000,
  label: 'Preliminary budget',
  lines: [
    { label: 'Research and development', amount: 105000 },
    { label: 'Pre-production', amount: 125000 },
    { label: 'Production', amount: 300000 },
    { label: 'Post-production and finishing', amount: 190000 },
    { label: 'Book development', amount: 35000 },
    { label: 'Child safeguarding, legal, and insurance', amount: 25000 },
    { label: 'Travel, health, and security reserve', amount: 35000 },
    { label: 'Contingency', amount: 35000 },
  ],
};

// Sections whose detailed content exists only in the original source.
export const awaitingSource: Record<string, string> = {
  story: 'The full story map and the list of editorial decisions',
  timeline: 'The week-by-week entries',
  caveats: 'The Niger school-year calendar and travel-window caveats',
  sources: 'The sources and references list',
};
