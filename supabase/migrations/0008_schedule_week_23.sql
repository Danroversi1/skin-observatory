-- Week 23 (May 3–9, 2027) for the printed-book release, plus book items W14–W23.
-- (Applied to the project as migration "schedule_week_23_book_items"; see that migration for the item rows.)
alter table public.schedule_items drop constraint if exists schedule_items_week_check;
alter table public.schedule_items add constraint schedule_items_week_check check (week between 1 and 23);
-- move_schedule_item() now accepts weeks 1–23.
