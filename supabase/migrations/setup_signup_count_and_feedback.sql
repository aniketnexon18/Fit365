-- 1. Live Signed-Up Users Count RPC (safe integer only, no emails/phones exposed)
create or replace function public.get_signed_up_users_count()
returns integer
language sql
security definer
set search_path = ''
as $$
  select greatest(
    (select count(*)::integer from auth.users),
    (select count(*)::integer from public.athlete_signups)
  );
$$;

revoke all on function public.get_signed_up_users_count() from public;
grant execute on function public.get_signed_up_users_count() to anon, authenticated;

-- 2. Public Feedback Table (anyone can submit and read feedback)
create table if not exists public.site_feedback (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(trim(author_name)) between 1 and 80),
  rating integer not null default 5 check (rating between 1 and 5),
  message text not null check (char_length(trim(message)) between 2 and 600),
  created_at timestamptz not null default now()
);

create index if not exists idx_site_feedback_created_at on public.site_feedback (created_at desc);

alter table public.site_feedback enable row level security;

drop policy if exists "Anyone can read feedback" on public.site_feedback;
create policy "Anyone can read feedback"
  on public.site_feedback
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can submit feedback" on public.site_feedback;
create policy "Anyone can submit feedback"
  on public.site_feedback
  for insert
  to anon, authenticated
  with check (
    char_length(trim(author_name)) between 1 and 80
    and rating between 1 and 5
    and char_length(trim(message)) between 2 and 600
  );
