-- Discount & Referral Codes for PrepVault
-- Run this in Supabase Dashboard -> PrepVault -> SQL Editor

create table if not exists public.discount_codes (
  code text primary key,              -- stored uppercase, e.g. 'EARLYBIRD', 'SAVE15'
  discount_percent integer not null check (discount_percent between 1 and 99),
  final_amount_paise integer check (final_amount_paise is null or final_amount_paise >= 100),
  partner_name text,                  -- e.g. 'Early Bird', 'Partner Name' (for referral tracking)
  is_active boolean not null default true,
  max_uses integer,                   -- null = unlimited
  used_count integer not null default 0,
  expires_at timestamptz,             -- null = never expires
  created_at timestamptz not null default now()
);

alter table public.discount_codes enable row level security;

-- Explicit grants for Edge Functions (service_role)
grant select on public.discount_codes to service_role;
grant update (used_count) on public.discount_codes to service_role;

-- Track coupon usage directly on payments for collaborator payout reporting
alter table public.payments
  add column if not exists discount_code text references public.discount_codes (code) on delete set null,
  add column if not exists discount_amount integer not null default 0;

-- Also store the referral/discount code on user_access so you can see per user
alter table public.user_access
  add column if not exists discount_code text references public.discount_codes (code) on delete set null;

grant select, insert, update on public.payments to service_role;
grant select, insert, update on public.user_access to service_role;

-- Atomic increment helper called by verify-razorpay-payment after payment succeeds
create or replace function public.increment_discount_code_usage(p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.discount_codes
  set used_count = used_count + 1
  where code = upper(trim(p_code));
end;
$$;

grant execute on function public.increment_discount_code_usage(text) to service_role;

-- Example codes (uncomment & customize if you want starter codes)
-- insert into public.discount_codes (code, discount_percent, final_amount_paise, partner_name)
-- values
--   ('EARLYBIRD', 10, 8900, 'Early Bird'),
--   ('SAVE15', 15, 8500, 'Launch Promo')
-- on conflict (code) do nothing;
