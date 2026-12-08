// Section ids match the anchors in content/project.html and the ids used by
// the comments imported from the old site (which filed "premise" under
// "research" and "journey" under "story-map").
export const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'approach', label: 'The brief' },
  { id: 'research', label: 'The research' },
  { id: 'data-intelligence', label: 'Countries & Dermatology' },
  { id: 'youth-version', label: 'In her words' },
  { id: 'story-map', label: 'Journey & story map' },
  { id: 'decisions', label: 'Development agenda' },
  { id: 'countries', label: 'Countries and Girl Education' },
  { id: 'casting', label: 'Candidate routes' },
  { id: 'directors', label: 'Directors' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'budget', label: 'Budget' },
  { id: 'scenarios', label: 'Budget scenarios' },
  { id: 'production-management', label: 'Production management' },
  { id: 'spec', label: 'Partner version: Spec' },
  { id: 'ballpark', label: 'Partner version: Ballpark request' },
] as const;

export function sectionFor(el: Element | null): string {
  const id = el?.closest('.section[id]')?.id ?? 'overview';
  const mapped = id === 'premise' ? 'research' : id === 'journey' ? 'story-map' : id === 'investigator' ? 'casting' : id;
  return SECTIONS.some((s) => s.id === mapped) ? mapped : 'overview';
}
