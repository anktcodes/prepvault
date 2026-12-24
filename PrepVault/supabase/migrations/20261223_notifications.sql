-- Option C Broadcast Notifications for PrepVault
-- Run this SQL in Supabase Dashboard -> SQL Editor

-- 1. Stores each authenticated user's Expo push token
create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email text,
  token text not null,
  platform text not null default 'android',
  updated_at timestamptz not null default now()
);

-- Safe migration if table already exists
alter table public.push_tokens
  add column if not exists email text;

alter table public.push_tokens enable row level security;

-- Authenticated users can manage only their own push token
drop policy if exists "Users can insert own push token" on public.push_tokens;
create policy "Users can insert own push token"
  on public.push_tokens for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own push token" on public.push_tokens;
create policy "Users can update own push token"
  on public.push_tokens for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can select own push token" on public.push_tokens;
create policy "Users can select own push token"
  on public.push_tokens for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own push token" on public.push_tokens;
create policy "Users can delete own push token"
  on public.push_tokens for delete
  to authenticated
  using (auth.uid() = user_id);

-- 2. Notification broadcast history & trigger table
-- Insert a row from Supabase Table Editor to broadcast via the Database Webhook.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  target text not null default 'all' check (target in ('all', 'free', 'paid')),
  target_user_id uuid references auth.users (id) on delete set null,
  sent_count integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'sent', 'partial', 'no_tokens', 'failed')),
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

-- Signed-in users may read broadcast history (useful if you add an in-app inbox later)
-- Inserts / updates are restricted to the Supabase Table Editor (service role / postgres)
drop policy if exists "Authenticated users can read notifications" on public.notifications;
create policy "Authenticated users can read notifications"
  on public.notifications for select
  to authenticated
  using (true);

create index if not exists idx_push_tokens_user_id on public.push_tokens (user_id);
create index if not exists idx_notifications_created_at on public.notifications (created_at desc);

-- Explicit table grants (required for Edge Function service_role & app authenticated role)
grant select, insert, update, delete on public.push_tokens to authenticated;
grant select on public.push_tokens to service_role;
grant select on public.notifications to authenticated;
grant select, update on public.notifications to service_role;
grant select on public.user_access to service_role;

-- Backfill email for any existing push_tokens rows
update public.push_tokens pt
set email = u.email
from auth.users u
where pt.user_id = u.id and pt.email is null;
