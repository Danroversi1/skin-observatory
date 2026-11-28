import { readFileSync } from 'node:fs';
import path from 'node:path';
import Feedback from '@/components/Feedback';
import ScheduleBoard from '@/components/ScheduleBoard';
import { SECTIONS } from '@/lib/sections';

// The page body is the original project page, kept as HTML in
// content/project.html. Revisions edit that file.
const html = readFileSync(path.join(process.cwd(), 'content', 'project.html'), 'utf8');

export default function Home() {
  return (
    <>
      <div id="project" dangerouslySetInnerHTML={{ __html: html }} />
      <ScheduleBoard />
      <Feedback sections={SECTIONS} />
    </>
  );
}
