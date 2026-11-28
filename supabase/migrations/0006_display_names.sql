create or replace function public.my_display_name()
returns text language sql stable security definer set search_path = ''
as $$ select display_name from public.project_members where user_id = auth.uid() $$;

create or replace function public.set_display_name(p_name text)
returns text language plpgsql security definer set search_path = ''
as $$
declare v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 60 then
    raise exception 'Use a name between 2 and 60 characters.';
  end if;
  if position('@' in v_name) > 0 then
    raise exception 'Please use your name, not an email address.';
  end if;
  update public.project_members set display_name = v_name where user_id = auth.uid();
  if not found then raise exception 'No access to this project.'; end if;
  update public.comments set author_name = v_name where author_id = auth.uid();
  return v_name;
end $$;

revoke execute on function public.my_display_name() from public, anon;
revoke execute on function public.set_display_name(text) from public, anon;
grant execute on function public.my_display_name() to authenticated;
grant execute on function public.set_display_name(text) to authenticated;
