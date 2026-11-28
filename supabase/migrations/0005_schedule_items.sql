-- Week-by-week schedule as movable items.
create table public.schedule_items (
  id         uuid primary key default gen_random_uuid(),
  week       int not null check (week between 1 and 22),
  position   int not null default 0,
  phase      text not null check (phase in ('rd','greenlight','prep','prod','post','book','decision')),
  body       text not null check (char_length(body) between 1 and 600),
  link_href  text,
  link_label text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create index schedule_items_week_idx on public.schedule_items (week, position);
alter table public.schedule_items enable row level security;
revoke all on public.schedule_items from anon, authenticated;
-- The schedule is part of the public page, so anyone may read it.
grant select on public.schedule_items to anon, authenticated;
create policy schedule_public_read on public.schedule_items for select to anon, authenticated using (true);

-- Only the project owner may move items. p_before = the item to place it in front of, or null for the end of the week.
create or replace function public.move_schedule_item(p_id uuid, p_week int, p_before uuid default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_pos int;
begin
  if public.my_role() is distinct from 'owner' then
    raise exception 'Only the project owner can change the schedule' using errcode = '42501';
  end if;
  if p_week < 1 or p_week > 22 then
    raise exception 'Week must be between 1 and 22';
  end if;
  perform 1 from public.schedule_items where week = p_week for update;
  if p_before is not null and p_before <> p_id then
    select position into v_pos from public.schedule_items where id = p_before and week = p_week;
  end if;
  if v_pos is null then
    select coalesce(max(position), 0) + 10 into v_pos from public.schedule_items where week = p_week and id <> p_id;
  else
    update public.schedule_items set position = position + 10 where week = p_week and position >= v_pos and id <> p_id;
  end if;
  update public.schedule_items set week = p_week, position = v_pos, updated_at = now(), updated_by = auth.uid() where id = p_id;
  if not found then
    raise exception 'Schedule item not found' using errcode = 'P0002';
  end if;
end $$;
revoke execute on function public.move_schedule_item(uuid, int, uuid) from public, anon;
grant execute on function public.move_schedule_item(uuid, int, uuid) to authenticated;
alter publication supabase_realtime add table public.schedule_items;

insert into public.schedule_items (id, week, position, phase, body, link_href, link_label) values
('00000000-0000-4000-8000-000000000001', 1, 10, 'rd', 'Confirm Niger as the lead setting; build the Niger–Australia comparison.', null, null),
('00000000-0000-4000-8000-000000000002', 1, 20, 'rd', 'Verify the 18-versus-16 count and definitions with the study team.', null, null),
('00000000-0000-4000-8000-000000000003', 1, 30, 'rd', 'All outreach starts this week.', null, null),
('00000000-0000-4000-8000-000000000004', 1, 40, 'rd', 'Work with L’Oréal to reach out and schedule a call with ILDS; coordinate to get all the raw data from the study.', null, null),
('00000000-0000-4000-8000-000000000005', 2, 10, 'rd', 'Verify school and youth-club referral channels.', null, null),
('00000000-0000-4000-8000-000000000006', 2, 20, 'rd', 'Research journalist leads; start interviews with adult consultants.', null, null),
('00000000-0000-4000-8000-000000000007', 2, 30, 'rd', 'Call with ILDS takes place; data is sent to the agency.', null, null),
('00000000-0000-4000-8000-000000000008', 2, 40, 'rd', 'Share the open invitation through schools, clubs, and approved youth partners; receive guardian-mediated referrals.', null, null),
('00000000-0000-4000-8000-000000000009', 2, 50, 'rd', 'Draft open call and family explainer; map legal questions.', null, null),
('00000000-0000-4000-8000-000000000010', 2, 60, 'rd', 'Analyze data.', null, null),
('00000000-0000-4000-8000-000000000011', 2, 70, 'rd', 'Develop the journalist and Fatima age-appropriate study guideline.', '#youth-version', 'Starter version'),
('00000000-0000-4000-8000-000000000012', 2, 80, 'rd', 'Open question: do we need an educator consultant?', null, null),
('00000000-0000-4000-8000-000000000013', 3, 10, 'rd', 'Select journalist consultant.', null, null),
('00000000-0000-4000-8000-000000000014', 4, 10, 'rd', 'Holiday week: finish the study primer and referral pack; no direct approaches to students.', null, null),
('00000000-0000-4000-8000-000000000015', 4, 20, 'rd', 'Calls with candidate girls and their families: educator-led, with a guardian or trusted adult involved, including a short learning exercise; check availability, language, and comfort.', null, null),
('00000000-0000-4000-8000-000000000016', 5, 10, 'rd', 'Holiday / desk-research week: translate materials, map safeguarding, check field feasibility.', null, null),
('00000000-0000-4000-8000-000000000017', 5, 20, 'rd', 'Calls with candidate girls and their families continue.', null, null),
('00000000-0000-4000-8000-000000000018', 6, 10, 'rd', 'Lock the partner student with her assent and guardian agreement.', null, null),
('00000000-0000-4000-8000-000000000019', 6, 20, 'rd', 'Start coordinating travel: passports, visas, guardian accompaniment, and school permission.', null, null),
('00000000-0000-4000-8000-000000000020', 6, 30, 'greenlight', 'Complete treatment, story access plan, preliminary budget, journalist agreement, and travel/security go-no-go.', null, null),
('00000000-0000-4000-8000-000000000021', 7, 10, 'rd', 'Award production company and journalist.', null, null),
('00000000-0000-4000-8000-000000000022', 7, 20, 'rd', 'Continue travel paperwork; confirm the school’s written calendar for the Ramadan break.', null, null),
('00000000-0000-4000-8000-000000000023', 7, 30, 'prep', 'Confirm school schedule, releases, consent process, participant care plan, equipment, and remote interview setup.', null, null),
('00000000-0000-4000-8000-000000000024', 8, 10, 'rd', 'School and guardian planning with the partner student; agree her reporting plan and who accompanies her on each trip.', null, null),
('00000000-0000-4000-8000-000000000025', 8, 20, 'prep', 'Lock reporting approach, local crew plan, translation, locations, and production calendar.', null, null),
('00000000-0000-4000-8000-000000000026', 9, 10, 'rd', 'Map the story network: teacher, pediatrician or local health professional, voluntary community voices, local official if relevant, and study scientists.', null, null),
('00000000-0000-4000-8000-000000000027', 9, 20, 'rd', 'Add a source-check for the Niger count and Niamey distribution.', null, null),
('00000000-0000-4000-8000-000000000028', 9, 30, 'rd', 'Match each person to a stop on the question trail.', '#question-trail', 'Question trail'),
('00000000-0000-4000-8000-000000000029', 10, 10, 'prod', 'Film the student’s first questions, school life, and conversation with her teacher.', null, null),
('00000000-0000-4000-8000-000000000030', 11, 10, 'prod', 'Filming of first questions, school life, and the teacher conversation continues.', null, null),
('00000000-0000-4000-8000-000000000031', 13, 10, 'prep', 'Rehearse the student’s reporting method; test map/data visuals; prepare interview briefs.', null, null),
('00000000-0000-4000-8000-000000000032', 14, 10, 'prep', 'Final safety review and production go/no-go; confirm local or remote scientist participation.', null, null),
('00000000-0000-4000-8000-000000000033', 16, 10, 'prod', 'Film health-system reporting and community conversations with voluntary, informed participants.', null, null),
('00000000-0000-4000-8000-000000000034', 17, 10, 'prod', 'Film local-official and researcher interviews where appropriate; capture reflection and pickups; wrap.', null, null),
('00000000-0000-4000-8000-000000000035', 18, 10, 'post', 'Ingest, transcript, translation, paper edit, and first assembly.', null, null),
('00000000-0000-4000-8000-000000000036', 19, 10, 'post', 'Build the story edit; reconcile and fact-check the Niger dermatologist counts, dates, and definitions.', null, null),
('00000000-0000-4000-8000-000000000037', 19, 20, 'book', 'Develop book outline and sample chapter.', null, null),
('00000000-0000-4000-8000-000000000038', 20, 10, 'post', 'Prepare rough cut; review for clarity, privacy, consent, and the student’s understanding of the story.', null, null),
('00000000-0000-4000-8000-000000000039', 21, 10, 'post', 'Revise and deliver an internal rough cut plus book proposal / sample chapter for next-stage approval.', null, null),
('00000000-0000-4000-8000-000000000040', 22, 10, 'decision', 'Review notes, confirm remaining edit and finishing schedule, and approve book and feature-film path.', null, null);
