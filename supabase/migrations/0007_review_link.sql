-- A shareable review link: anyone who opens it can comment (as a commenter),
-- using a Supabase anonymous session. Notes still wait for the owner's approval.

create table public.review_links (
  id         uuid primary key default gen_random_uuid(),
  token      text not null unique,
  active     boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
alter table public.review_links enable row level security;
create policy review_links_owner_read on public.review_links for select to authenticated
  using ((select public.my_role()) = 'owner');

-- Existing members keep their role even without an email on the session.
create or replace function public.claim_invite()
returns public.member_role
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text := lower(auth.jwt() ->> 'email');
  v_role  public.member_role;
begin
  if v_uid is null then return null; end if;
  select role into v_role from public.project_members where user_id = v_uid;
  if found then return v_role; end if;
  if v_email is null then return null; end if;
  delete from public.project_invites where email = v_email returning role into v_role;
  if not found then return null; end if;
  insert into public.project_members (user_id, email, role) values (v_uid, v_email, v_role);
  return v_role;
end $$;

create or replace function public.create_review_link()
returns text language plpgsql security definer set search_path = ''
as $$
declare v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if public.my_role() is distinct from 'owner' then raise exception 'Only the owner can do this.'; end if;
  update public.review_links set active = false, revoked_at = now() where active;
  delete from public.project_members where email like '%@guest.invalid';
  insert into public.review_links (token, created_by) values (v_token, auth.uid());
  return v_token;
end $$;

create or replace function public.revoke_review_link()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if public.my_role() is distinct from 'owner' then raise exception 'Only the owner can do this.'; end if;
  update public.review_links set active = false, revoked_at = now() where active;
  delete from public.project_members where email like '%@guest.invalid';
end $$;

create or replace function public.join_with_link(p_token text)
returns public.member_role language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text := lower(auth.jwt() ->> 'email');
  v_role  public.member_role;
begin
  if v_uid is null then raise exception 'Sign in first.'; end if;
  select role into v_role from public.project_members where user_id = v_uid;
  if found then return v_role; end if;
  if not exists (select 1 from public.review_links where active and token = p_token) then
    raise exception 'This review link is no longer active.';
  end if;
  if (select count(*) from public.project_members where email like '%@guest.invalid') >= 300 then
    raise exception 'This review link has reached its limit. Ask the owner for a new one.';
  end if;
  insert into public.project_members (user_id, email, role)
  values (v_uid, coalesce(v_email, v_uid::text || '@guest.invalid'), 'commenter');
  return 'commenter';
end $$;

-- Cap how fast a non-owner can post, so a leaked link can't flood the board.
create or replace function public.comments_rate_limit()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and public.my_role() is distinct from 'owner'
     and (select count(*) from public.comments
          where author_id = auth.uid() and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'That’s a lot of notes in an hour. Please try again later.';
  end if;
  return new;
end $$;
create trigger comments_rate_limit before insert on public.comments
  for each row execute function public.comments_rate_limit();

revoke execute on function public.create_review_link(), public.revoke_review_link(),
  public.join_with_link(text), public.comments_rate_limit() from public, anon;
grant execute on function public.create_review_link(), public.revoke_review_link(),
  public.join_with_link(text) to authenticated;
