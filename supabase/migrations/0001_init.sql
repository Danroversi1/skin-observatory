-- Skin Observatory: roles, comments, revision queue, RLS.
-- Apply to a dedicated Supabase project (not "Studio").

create type public.member_role as enum ('owner', 'editor', 'commenter');
create type public.comment_status as enum (
  'pending', 'queued', 'preparing', 'editing', 'building', 'publishing',
  'action_required', 'failed', 'resolved', 'dismissed'
);

-- ---------------------------------------------------------------- membership
create table public.project_members (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  display_name text,
  role         public.member_role not null default 'commenter',
  created_at   timestamptz not null default now()
);

-- Access is granted by invitation. An invite is claimed at sign-in by the
-- user whose verified email matches.
create table public.project_invites (
  email      text primary key check (email = lower(email)),
  role       public.member_role not null default 'commenter',
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create or replace function public.my_role()
returns public.member_role
language sql stable security definer set search_path = ''
as $$ select role from public.project_members where user_id = (select auth.uid()) $$;

create or replace function public.is_member()
returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.project_members where user_id = (select auth.uid())) $$;

create or replace function public.claim_invite()
returns public.member_role
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text := lower(auth.jwt() ->> 'email');
  v_role  public.member_role;
begin
  if v_uid is null or v_email is null then
    return null;
  end if;
  select role into v_role from public.project_members where user_id = v_uid;
  if found then
    return v_role;
  end if;
  delete from public.project_invites where email = v_email returning role into v_role;
  if not found then
    return null;
  end if;
  insert into public.project_members (user_id, email, role) values (v_uid, v_email, v_role);
  return v_role;
end $$;

create or replace function public.invite_member(p_email text, p_role public.member_role default 'commenter')
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if public.my_role() is distinct from 'owner' then
    raise exception 'Only the project owner can invite collaborators' using errcode = '42501';
  end if;
  insert into public.project_invites (email, role, invited_by)
  values (lower(trim(p_email)), p_role, auth.uid())
  on conflict (email) do update set role = excluded.role, invited_by = excluded.invited_by;
end $$;

-- ------------------------------------------------------------------ comments
create table public.comments (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid references auth.users (id) on delete set null,
  author_name   text not null,
  section       text not null check (char_length(section) between 1 and 120),
  body          text not null check (char_length(body) between 1 and 2000),
  selected_text text check (selected_text is null or char_length(selected_text) <= 1000),
  status        public.comment_status not null default 'pending',
  legacy_id     text unique,               -- id from the old D1 database, if imported
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index comments_status_idx on public.comments (status, created_at);

create or replace function public.comments_before_insert()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- Service-role imports (no auth.uid()) keep the values they supply.
  if auth.uid() is not null then
    new.author_id := auth.uid();
    new.status := 'pending';
    new.legacy_id := null;
    select coalesce(nullif(display_name, ''), email) into new.author_name
      from public.project_members where user_id = auth.uid();
  end if;
  return new;
end $$;
create trigger comments_before_insert before insert on public.comments
  for each row execute function public.comments_before_insert();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;
create trigger comments_touch before update on public.comments
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------- revision jobs
create table public.revision_jobs (
  id               uuid primary key default gen_random_uuid(),
  comment_id       uuid not null unique references public.comments (id) on delete cascade,
  status           public.comment_status not null default 'queued'
                   check (status not in ('pending', 'dismissed')),
  progress         int not null default 0 check (progress between 0 and 100),
  message          text,
  error            text,
  attempts         int not null default 0,
  max_attempts     int not null default 3,
  claimed_by       text,
  lease_expires_at timestamptz,
  branch           text,
  commit_sha       text,
  deployment_id    text,
  deployment_url   text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  completed_at     timestamptz
);
create index revision_jobs_status_idx on public.revision_jobs (status, created_at);
create trigger revision_jobs_touch before update on public.revision_jobs
  for each row execute function public.touch_updated_at();

-- The comment's status always mirrors its job. A comment therefore becomes
-- 'resolved' only when the job does, and the job does only on a confirmed
-- production deployment (webhook or runner check).
create or replace function public.sync_comment_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.comments set status = new.status
   where id = new.comment_id and status is distinct from new.status;
  return new;
end $$;
create trigger revision_jobs_sync after insert or update of status on public.revision_jobs
  for each row execute function public.sync_comment_status();

create table public.job_events (
  id         bigint generated always as identity primary key,
  job_id     uuid not null references public.revision_jobs (id) on delete cascade,
  status     public.comment_status not null,
  message    text,
  created_at timestamptz not null default now()
);
create index job_events_job_idx on public.job_events (job_id, created_at);

create or replace function public.log_job_event()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status
     or new.message is distinct from old.message or new.error is distinct from old.error then
    insert into public.job_events (job_id, status, message)
    values (new.id, new.status, coalesce(new.error, new.message));
  end if;
  return new;
end $$;
create trigger revision_jobs_log after insert or update on public.revision_jobs
  for each row execute function public.log_job_event();

create table public.runner_heartbeats (
  runner_id    text primary key,
  provider     text not null,
  version      text,
  started_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- Vercel webhook deliveries already processed (duplicate protection).
create table public.webhook_events (
  id          text primary key,
  type        text not null,
  received_at timestamptz not null default now()
);

-- ------------------------------------------------------------ owner actions
create or replace function public.approve_comment(p_comment_id uuid)
returns public.revision_jobs
language plpgsql security definer set search_path = ''
as $$
declare
  v_status public.comment_status;
  v_job    public.revision_jobs;
begin
  if public.my_role() is distinct from 'owner' then
    raise exception 'Only the project owner can approve notes' using errcode = '42501';
  end if;
  select status into v_status from public.comments where id = p_comment_id for update;
  if not found then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;
  if v_status = 'dismissed' then
    raise exception 'This note was dismissed and cannot be queued';
  end if;
  -- Idempotent: comment_id is unique, so a second click (or a retried
  -- request) returns the existing job instead of creating another.
  insert into public.revision_jobs (comment_id, message)
  values (p_comment_id, 'Approved; waiting for the runner')
  on conflict (comment_id) do nothing;
  select * into v_job from public.revision_jobs where comment_id = p_comment_id;
  return v_job;
end $$;

create or replace function public.dismiss_comment(p_comment_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if public.my_role() is distinct from 'owner' then
    raise exception 'Only the project owner can dismiss notes' using errcode = '42501';
  end if;
  update public.comments set status = 'dismissed'
   where id = p_comment_id and status = 'pending';
  if not found then
    raise exception 'Only pending notes can be dismissed';
  end if;
end $$;

create or replace function public.retry_job(p_job_id uuid)
returns public.revision_jobs
language plpgsql security definer set search_path = ''
as $$
declare v_job public.revision_jobs;
begin
  if public.my_role() is distinct from 'owner' then
    raise exception 'Only the project owner can retry jobs' using errcode = '42501';
  end if;
  -- Same job row is reused; the runner looks for an existing commit carrying
  -- this job id before editing again, so a retry cannot duplicate a revision.
  update public.revision_jobs
     set status = 'queued', progress = 0, error = null, attempts = 0,
         message = 'Retry requested; waiting for the runner',
         claimed_by = null, lease_expires_at = null
   where id = p_job_id and status in ('failed', 'action_required')
  returning * into v_job;
  if not found then
    raise exception 'Only failed or action-required jobs can be retried';
  end if;
  return v_job;
end $$;

-- ------------------------------------------------------- runner (service role)
-- Claims the oldest queued job, or one whose runner stopped renewing its
-- lease (restart/crash). SKIP LOCKED keeps two runners off the same job.
create or replace function public.claim_next_job(p_runner_id text, p_lease_seconds int default 300)
returns public.revision_jobs
language plpgsql security definer set search_path = ''
as $$
declare v_job public.revision_jobs;
begin
  loop
    select * into v_job from public.revision_jobs
     where status = 'queued'
        or (status in ('preparing', 'editing', 'building', 'publishing')
            and lease_expires_at < now())
     order by created_at
     for update skip locked
     limit 1;
    if not found then
      return null;
    end if;
    -- A job already pushed (publishing) only needs its deployment confirmed,
    -- so it is never failed for attempt count.
    if v_job.status <> 'publishing' and v_job.attempts >= v_job.max_attempts then
      update public.revision_jobs
         set status = 'failed', claimed_by = null, lease_expires_at = null,
             error = format('Stopped after %s attempts without finishing. Last stage: %s.', v_job.attempts, v_job.status)
       where id = v_job.id;
      continue;
    end if;
    update public.revision_jobs
       set claimed_by = p_runner_id,
           lease_expires_at = now() + make_interval(secs => p_lease_seconds),
           attempts = attempts + (case when status = 'publishing' then 0 else 1 end),
           status = (case when status = 'publishing' then 'publishing' else 'preparing' end)::public.comment_status,
           progress = (case when status = 'publishing' then progress else 10 end),
           message = (case when status = 'publishing' then 'Runner resumed; confirming deployment'
                           else 'Runner claimed the job' end),
           error = null
     where id = v_job.id
    returning * into v_job;
    return v_job;
  end loop;
end $$;

-- ---------------------------------------------------------------- privileges
revoke execute on all functions in schema public from public, anon;
grant execute on function public.my_role(), public.is_member(), public.claim_invite(),
  public.invite_member(text, public.member_role), public.approve_comment(uuid),
  public.dismiss_comment(uuid), public.retry_job(uuid) to authenticated;
revoke execute on function public.claim_next_job(text, int) from authenticated;
grant execute on function public.claim_next_job(text, int) to service_role;

alter table public.project_members   enable row level security;
alter table public.project_invites   enable row level security;
alter table public.comments          enable row level security;
alter table public.revision_jobs     enable row level security;
alter table public.job_events        enable row level security;
alter table public.runner_heartbeats enable row level security;
alter table public.webhook_events    enable row level security;

-- Anonymous visitors get nothing. Signed-in users without membership get
-- nothing. Members read; the only client write is inserting their own
-- pending comment. Every status change goes through the functions above or
-- the service role (runner, webhook).
revoke all on public.project_members, public.project_invites, public.comments,
  public.revision_jobs, public.job_events, public.runner_heartbeats, public.webhook_events
  from anon, authenticated;
grant select on public.project_members, public.project_invites, public.comments,
  public.revision_jobs, public.job_events, public.runner_heartbeats to authenticated;
grant insert (section, body, selected_text, author_name) on public.comments to authenticated;

create policy members_read on public.project_members for select to authenticated
  using ((select public.is_member()));
create policy invites_owner_read on public.project_invites for select to authenticated
  using ((select public.my_role()) = 'owner');
create policy comments_member_read on public.comments for select to authenticated
  using ((select public.is_member()));
create policy comments_member_insert on public.comments for insert to authenticated
  with check ((select public.is_member()) and author_id = (select auth.uid()) and status = 'pending');
create policy jobs_member_read on public.revision_jobs for select to authenticated
  using ((select public.is_member()));
create policy events_member_read on public.job_events for select to authenticated
  using ((select public.is_member()));
create policy heartbeats_member_read on public.runner_heartbeats for select to authenticated
  using ((select public.is_member()));
-- webhook_events: no policies; service role only.

-- Live updates for the review board.
alter publication supabase_realtime add table public.comments, public.revision_jobs, public.runner_heartbeats;
