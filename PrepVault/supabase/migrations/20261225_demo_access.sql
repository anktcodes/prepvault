-- Temporary Demo / Collaborator Access for PrepVault
-- Run this in Supabase Dashboard -> PrepVault -> SQL Editor

alter table public.user_access
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_expires_at timestamptz;

-- Example: grant 7-day demo access by email (after user signs up once)
-- insert into public.user_access (user_id, email, is_paid, is_demo, demo_expires_at)
-- select id, email, false, true, now() + interval '7 days'
-- from auth.users
-- where email = 'collaborator@example.com'
-- on conflict (user_id) do update set
--   is_demo = true,
--   demo_expires_at = excluded.demo_expires_at;

-- To revoke early:
-- update public.user_access set is_demo = false where email = 'collaborator@example.com';
