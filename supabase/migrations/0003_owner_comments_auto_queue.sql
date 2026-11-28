-- A note written by the project owner needs no separate approval: it is queued at once.
create or replace function public.auto_queue_owner_comment()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'pending' and new.author_id is not null and exists (
       select 1 from public.project_members where user_id = new.author_id and role = 'owner') then
    insert into public.revision_jobs (comment_id, message)
    values (new.id, 'Owner note; queued automatically')
    on conflict (comment_id) do nothing;
  end if;
  return new;
end $$;
create trigger comments_auto_queue after insert on public.comments
  for each row execute function public.auto_queue_owner_comment();
revoke execute on function public.auto_queue_owner_comment() from public, anon, authenticated;
