export type Phase = 'rd' | 'greenlight' | 'prep' | 'prod' | 'post' | 'book' | 'decision';
export type ScheduleItem = {
  id: string; week: number; position: number; phase: Phase | string;
  body: string; link_href: string | null; link_label: string | null;
};

export const PHASES: Record<string, { label: string; bar: string }> = {
  rd: { label: 'Casting, Narrative R&D, Bidding', bar: 'rd' },
  greenlight: { label: 'R&D greenlight', bar: 'rd' },
  prep: { label: 'Pre-production', bar: 'prep' },
  prod: { label: 'Production', bar: 'prod' },
  post: { label: 'Post-production', bar: 'post' },
  book: { label: 'Book development', bar: 'book' },
  decision: { label: 'Next-stage decision', bar: 'book' },
};

// 23 planning weeks: W01 starts Monday November 30, 2026; W22 ends April 30, 2027; W23 is May 3–9, 2027.
export const WEEKS = [
  'Nov 30–Dec 6', 'Dec 7–13', 'Dec 14–20', 'Dec 21–27', 'Dec 28–Jan 3', 'Jan 4–10', 'Jan 11–17', 'Jan 18–24',
  'Jan 25–31', 'Feb 1–7', 'Feb 8–14', 'Feb 15–21', 'Feb 22–28', 'Mar 1–7', 'Mar 8–14', 'Mar 15–21',
  'Mar 22–28', 'Mar 29–Apr 4', 'Apr 5–11', 'Apr 12–18', 'Apr 19–25', 'Apr 26–30', 'May 3–9',
];
export const wk = (n: number) => `W${String(n).padStart(2, '0')}`;
