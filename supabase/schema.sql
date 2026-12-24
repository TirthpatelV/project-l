-- Smart Reading Library Management System - Supabase PostgreSQL Schema
-- Run this SQL in your Supabase SQL Editor to initialize tables, constraints, RLS, and seed seats.

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- 1. Admin Profiles (linked to Supabase Auth users)
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);

-- 2. Seats
create table if not exists public.seats (
  id uuid primary key default gen_random_uuid(),
  seat_number text not null unique,
  row_label text not null,
  zone text not null default 'Quiet Zone',
  sort_order integer not null default 0,
  status text not null default 'vacant' check (status in ('vacant', 'occupied', 'reserved')),
  has_power_outlet boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Members
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  mobile text not null,
  email text,
  plan_name text not null default 'Full-Day Desk',
  monthly_fee numeric(10, 2) not null default 1500,
  status text not null default 'active' check (status in ('active', 'inactive')),
  joined_at date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Seat Assignments (enforces business rules: max 1 active member per seat, max 1 active seat per member)
create table if not exists public.seat_assignments (
  id uuid primary key default gen_random_uuid(),
  seat_id uuid not null references public.seats(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  assignment_type text not null check (assignment_type in ('occupied', 'reserved')),
  is_active boolean not null default true,
  start_date date not null,
  expiry_date date not null,
  reservation_date date,
  expected_start_date date,
  monthly_fee numeric(10, 2) not null,
  payment_status text not null default 'paid' check (payment_status in ('paid', 'pending', 'overdue')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz
);

create unique index if not exists unique_active_seat_assignment
  on public.seat_assignments (seat_id)
  where (is_active = true);

create unique index if not exists unique_active_member_assignment
  on public.seat_assignments (member_id)
  where (is_active = true);

-- 5. Payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  assignment_id uuid references public.seat_assignments(id) on delete set null,
  amount numeric(10, 2) not null,
  payment_date date not null default current_date,
  billing_month text not null,
  method text not null default 'upi' check (method in ('cash', 'upi', 'card', 'bank_transfer')),
  status text not null default 'paid' check (status in ('paid', 'pending', 'overdue')),
  reference_no text,
  notes text,
  created_at timestamptz not null default now()
);

-- 6. Seat History (Audit Log)
create table if not exists public.seat_history (
  id uuid primary key default gen_random_uuid(),
  seat_id uuid references public.seats(id) on delete set null,
  seat_number text not null,
  member_id uuid references public.members(id) on delete set null,
  member_name text,
  action text not null check (
    action in (
      'assigned_occupied',
      'reserved',
      'converted_to_occupied',
      'released_to_vacant',
      'reservation_cancelled',
      'transferred_from',
      'transferred_to',
      'seat_added',
      'seat_removed'
    )
  ),
  previous_status text,
  new_status text,
  details text not null,
  performed_by text,
  created_at timestamptz not null default now()
);

-- Helper function to check admin role in RLS
create or replace function public.is_library_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.admin_profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Public aggregate function (no PII exposed to anonymous visitors)
create or replace function public.get_public_seat_availability()
returns table (
  total_seats bigint,
  vacant_seats bigint,
  occupied_seats bigint,
  reserved_seats bigint
)
language sql
security definer
stable
as $$
  select
    count(*)::bigint as total_seats,
    count(*) filter (where status = 'vacant')::bigint as vacant_seats,
    count(*) filter (where status = 'occupied')::bigint as occupied_seats,
    count(*) filter (where status = 'reserved')::bigint as reserved_seats
  from public.seats;
$$;

grant execute on function public.get_public_seat_availability() to anon, authenticated;

-- Enable Row Level Security
alter table public.admin_profiles enable row level security;
alter table public.seats enable row level security;
alter table public.members enable row level security;
alter table public.seat_assignments enable row level security;
alter table public.payments enable row level security;
alter table public.seat_history enable row level security;

-- RLS Policies: Strictly admin-only access for operational tables
create policy "Admins can view own profile"
  on public.admin_profiles for select
  using (auth.uid() = id);

create policy "Users can create own admin profile"
  on public.admin_profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'admin');

create or replace function public.handle_new_admin_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin_profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Library Admin'),
    'admin'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_admin on auth.users;
create trigger on_auth_user_created_admin
  after insert on auth.users
  for each row execute function public.handle_new_admin_user();

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_uid uuid := auth.uid();
begin
  if current_uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from auth.users where id = current_uid;
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

create policy "Admins full access to seats"
  on public.seats for all
  using (public.is_library_admin())
  with check (public.is_library_admin());

create policy "Admins full access to members"
  on public.members for all
  using (public.is_library_admin())
  with check (public.is_library_admin());

create policy "Admins full access to seat_assignments"
  on public.seat_assignments for all
  using (public.is_library_admin())
  with check (public.is_library_admin());

create policy "Admins full access to payments"
  on public.payments for all
  using (public.is_library_admin())
  with check (public.is_library_admin());

create policy "Admins full access to seat_history"
  on public.seat_history for all
  using (public.is_library_admin())
  with check (public.is_library_admin());

-- Optional Seed Data: 32 Seats across Rows A-D
insert into public.seats (seat_number, row_label, zone, sort_order, status, has_power_outlet)
values
  ('A1', 'A', 'Window Quiet Row', 1, 'vacant', true),
  ('A2', 'A', 'Window Quiet Row', 2, 'vacant', true),
  ('A3', 'A', 'Window Quiet Row', 3, 'vacant', true),
  ('A4', 'A', 'Window Quiet Row', 4, 'vacant', true),
  ('A5', 'A', 'Window Quiet Row', 5, 'vacant', true),
  ('A6', 'A', 'Window Quiet Row', 6, 'vacant', true),
  ('A7', 'A', 'Window Quiet Row', 7, 'vacant', true),
  ('A8', 'A', 'Window Quiet Row', 8, 'vacant', true),
  ('B1', 'B', 'Central Study Hall', 9, 'vacant', true),
  ('B2', 'B', 'Central Study Hall', 10, 'vacant', true),
  ('B3', 'B', 'Central Study Hall', 11, 'vacant', true),
  ('B4', 'B', 'Central Study Hall', 12, 'vacant', true),
  ('B5', 'B', 'Central Study Hall', 13, 'vacant', true),
  ('B6', 'B', 'Central Study Hall', 14, 'vacant', true),
  ('B7', 'B', 'Central Study Hall', 15, 'vacant', true),
  ('B8', 'B', 'Central Study Hall', 16, 'vacant', true),
  ('C1', 'C', 'Power & Lamp Desk', 17, 'vacant', true),
  ('C2', 'C', 'Power & Lamp Desk', 18, 'vacant', true),
  ('C3', 'C', 'Power & Lamp Desk', 19, 'vacant', true),
  ('C4', 'C', 'Power & Lamp Desk', 20, 'vacant', true),
  ('C5', 'C', 'Power & Lamp Desk', 21, 'vacant', true),
  ('C6', 'C', 'Power & Lamp Desk', 22, 'vacant', true),
  ('C7', 'C', 'Power & Lamp Desk', 23, 'vacant', true),
  ('C8', 'C', 'Power & Lamp Desk', 24, 'vacant', true),
  ('D1', 'D', 'Focus Cabin Zone', 25, 'vacant', true),
  ('D2', 'D', 'Focus Cabin Zone', 26, 'vacant', true),
  ('D3', 'D', 'Focus Cabin Zone', 27, 'vacant', true),
  ('D4', 'D', 'Focus Cabin Zone', 28, 'vacant', true),
  ('D5', 'D', 'Focus Cabin Zone', 29, 'vacant', true),
  ('D6', 'D', 'Focus Cabin Zone', 30, 'vacant', true),
  ('D7', 'D', 'Focus Cabin Zone', 31, 'vacant', true),
  ('D8', 'D', 'Focus Cabin Zone', 32, 'vacant', true)
on conflict (seat_number) do nothing;

-- 7. Membership Plans (Admin-configurable monthly fees)
create table if not exists public.membership_plans (
  id text primary key,
  name text not null,
  badge text,
  price numeric(10, 2) not null check (price > 0),
  period text not null default 'month',
  hours text not null,
  description text not null,
  features jsonb not null default '[]'::jsonb,
  highlighted boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.membership_plans enable row level security;

create policy "Public can read membership plans"
  on public.membership_plans for select
  using (true);

create policy "Admins can manage membership plans"
  on public.membership_plans for all
  using (public.is_library_admin())
  with check (public.is_library_admin());

insert into public.membership_plans (id, name, badge, price, period, hours, description, features, highlighted, sort_order)
values
  ('half-day', 'Morning / Evening Shift', null, 900, 'month', '6 Hours Daily (6 AM–12 PM or 4 PM–10 PM)', 'Ideal for college students and working professionals who study in structured 6-hour blocks.', '["Dedicated reading zone seating","Dual-band high-speed Wi-Fi","Individual power socket & reading lamp","RO chilled & normal drinking water"]'::jsonb, false, 1),
  ('full-day', 'Full-Day Standard Desk', 'Most Popular', 1500, 'month', 'Full Access (6:00 AM – 11:00 PM)', 'Our flagship plan for competitive exam aspirants and full-time learners seeking uninterrupted focus.', '["Fixed reserved seat for the entire month","Ergonomic cushioned chair & wide oak desk","Air-conditioned silent hall with acoustic baffling","24/7 CCTV security & biometric entry","Daily newspapers & current affairs magazines"]'::jsonb, true, 2),
  ('premium-cabin', 'Premium Focus Cabin', 'Private Partition', 2200, 'month', 'Full Access + Personal Locker', 'Extra-wide private study cabin with high acoustic partitions and personal lockable storage.', '["Private partitioned study cabin (Zone D)","Personal lockable book & laptop locker","Priority power + USB-C fast charging port","Complimentary tea/coffee dispenser access","Flexible seat hold & priority renewal"]'::jsonb, false, 3)
on conflict (id) do nothing;

-- 8. Site Settings (CMS for Homepage, Logo, Hero, Hours, Facilities, Contact & Maps)
create table if not exists public.site_settings (
  key text primary key,
  content jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

create policy "Public can read site settings"
  on public.site_settings for select
  using (true);

create policy "Admins can manage site settings"
  on public.site_settings for all
  using (public.is_library_admin())
  with check (public.is_library_admin());
