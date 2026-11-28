-- Trigger functions are only ever run by their triggers; nobody calls them directly.
revoke execute on function public.comments_before_insert(), public.log_job_event(),
  public.sync_comment_status(), public.touch_updated_at() from public, anon, authenticated;
