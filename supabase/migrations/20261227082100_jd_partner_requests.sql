-- Only the trusted edge function can read or modify partner decisions.
create table if not exists public.jd_partner_requests (
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text not null check (char_length(email) between 3 and 254),
 status text not null default 'pending' check (status in ('pending','approved','revoked')),
 requested_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null
);
alter table public.jd_partner_requests enable row level security;
revoke all on public.jd_partner_requests from public, anon, authenticated;
grant select, insert, update, delete on public.jd_partner_requests to service_role;
