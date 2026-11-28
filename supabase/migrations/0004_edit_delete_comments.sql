-- Edit and delete notes.
--   Author: may edit or delete their own note while it is still pending.
--   Owner:  may edit or delete any note, except while a revision is being
--           worked on or published (and may not edit one already resolved).
create or replace function public.edit_comment(p_comment_id uuid, p_body text, p_section text default null)
returns public.comments
language plpgsql security definer set search_path = ''
as $$
declare
  v_c     public.comments;
  v_owner boolean := public.my_role() is not distinct from 'owner';
begin
  select * into v_c from public.comments where id = p_comment_id for update;
  if not found or public.my_role() is null then
    raise exception 'Note not found' using errcode = 'P0002';
  end if;
  if v_owner then
    if v_c.status in ('preparing', 'editing', 'building', 'publishing') then
      raise exception 'This note is being worked on and cannot be edited right now';
    elsif v_c.status = 'resolved' then
      raise exception 'This note is already resolved; add a new note instead';
    end if;
  elsif v_c.author_id is distinct from auth.uid() or v_c.status <> 'pending' then
    raise exception 'You can only edit your own notes while they are pending' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_body, ''))) = 0 then
    raise exception 'A note cannot be empty';
  end if;
  update public.comments
     set body = trim(p_body), section = coalesce(nullif(trim(p_section), ''), section)
   where id = p_comment_id
  returning * into v_c;
  return v_c;
end $$;

create or replace function public.delete_comment(p_comment_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_c     public.comments;
  v_owner boolean := public.my_role() is not distinct from 'owner';
begin
  select * into v_c from public.comments where id = p_comment_id for update;
  if not found or public.my_role() is null then
    raise exception 'Note not found' using errcode = 'P0002';
  end if;
  if v_owner then
    if v_c.status in ('preparing', 'editing', 'building', 'publishing') then
      raise exception 'This note is being worked on and cannot be deleted right now';
    end if;
  elsif v_c.author_id is distinct from auth.uid() or v_c.status <> 'pending' then
    raise exception 'You can only delete your own notes while they are pending' using errcode = '42501';
  end if;
  -- Removes the note and, through the foreign key, its revision job and history.
  delete from public.comments where id = p_comment_id;
end $$;

revoke execute on function public.edit_comment(uuid, text, text), public.delete_comment(uuid) from public, anon;
grant execute on function public.edit_comment(uuid, text, text), public.delete_comment(uuid) to authenticated;
