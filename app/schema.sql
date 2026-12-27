create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  finished_at timestamptz not null default now(),
  minutes int not null check (minutes between 1 and 600),
  sets int not null check (sets between 1 and 100),
  exercises text[] not null
);

create index workouts_user_date on public.workouts (user_id, finished_at desc);

-- Each person can only read and add their own workouts.
alter table public.workouts enable row level security;

create policy "read own workouts" on public.workouts
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "add own workouts" on public.workouts
  for insert to authenticated with check ((select auth.uid()) = user_id);

revoke all on public.workouts from anon, authenticated;
grant select, insert on public.workouts to authenticated;
