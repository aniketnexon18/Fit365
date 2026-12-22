-- Run this once in Supabase SQL Editor to expose ONLY the safe integer count
-- of signed-up users (without exposing any emails, phones, or personal data).
create or replace function public.get_signed_up_users_count()
returns integer
language sql
security definer
set search_path = ''
as $$
  select greatest(
    (select count(*)::integer from auth.users),
    (select count(distinct lower(email))::integer from public.athlete_signups)
  );
$$;

revoke all on function public.get_signed_up_users_count() from public;
grant execute on function public.get_signed_up_users_count() to anon, authenticated;
