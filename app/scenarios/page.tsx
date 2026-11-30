import { readFileSync } from 'node:fs';
import path from 'node:path';
import Feedback from '@/components/Feedback';
import ScheduleBoard from '@/components/ScheduleBoard';
import { SECTIONS } from '@/lib/sections';

export const metadata = { title: 'Budget scenarios · Skin Observatory' };

const read = (f: string) => readFileSync(path.join(process.cwd(), 'content', f), 'utf8');

// The timeline is the Calendar section of the project page, so the two tabs never drift apart.
function calendarSection(project: string) {
  const start = project.indexOf('<section class="section" id="calendar">');
  const end = project.indexOf('<section class="section" id="budget">');
  return start >= 0 && end > start ? project.slice(start, end) : '';
}

const header = `<header class="wrap topbar"><a class="brand" href="/" aria-label="Skin Observatory project home"><span class="brandmark"></span> L’Oréal × Skin Observatory</a><nav aria-label="Main navigation"><a href="/">Project</a><a href="#scenarios" aria-current="page">Budget scenarios</a><a href="#calendar">Timeline</a><a href="/review">Review</a></nav></header>`;
const footer = `<footer class="wrap footer"><span>Working concept · L’Oréal / Skin Observatory</span><span>Budget scenarios and timeline.</span></footer>`;

export default function Scenarios() {
  const html = `${header}<main id="top">${read('scenarios.html')}${calendarSection(read('project.html'))}</main>${footer}`;
  return (
    <>
      <div id="project" dangerouslySetInnerHTML={{ __html: html }} />
      <ScheduleBoard />
      <Feedback sections={SECTIONS} />
    </>
  );
}
