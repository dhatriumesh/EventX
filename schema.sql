-- =====================================================================
-- Event X · Supabase (PostgreSQL) database — Milestones 1 and 2
-- Tables, keys, validation, Row Level Security (who can see/change what)
-- and the check-in function. Applied to the Supabase project "event-x".
-- =====================================================================

create schema if not exists private;          -- not reachable from the website's API
create extension if not exists pgcrypto with schema extensions;

-- ---------- private settings (owner email, admin setup code hash) ----------
create table if not exists private.settings (
  key   text primary key,
  value text not null
);

-- =====================================================================
-- ACCOUNTS
-- =====================================================================
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null default '',
  email      text not null unique,
  role       text not null default 'attendee'
             check (role in ('admin','organizer','attendee','vendor','blocked')),
  created_at timestamptz not null default now()
);

create table public.invites (                      -- role given by an admin before sign-up
  email      text primary key,
  role       text not null check (role in ('organizer','attendee','vendor')),
  created_at timestamptz not null default now()
);

-- ---------- role helpers used by the security rules ----------
create or replace function public.my_email() returns text
language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'none')
$$;

create or replace function public.is_admin()  returns boolean language sql stable set search_path = '' as $$ select public.my_role() = 'admin' $$;
create or replace function public.is_staff()  returns boolean language sql stable set search_path = '' as $$ select public.my_role() in ('admin','organizer') $$;
create or replace function public.is_member() returns boolean language sql stable set search_path = '' as $$ select public.my_role() in ('admin','organizer','attendee','vendor') $$;

-- ---------- new account → profile (role picked at sign-up, or the admin's invite) ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r text; inv text;
begin
  r := lower(coalesce(new.raw_user_meta_data ->> 'role', 'attendee'));
  if r not in ('organizer','attendee','vendor') then r := 'attendee'; end if;   -- nobody signs up as admin
  select role into inv from public.invites where email = lower(new.email);
  if inv is not null then
    r := inv;
    delete from public.invites where email = lower(new.email);
  end if;
  insert into public.profiles (id, full_name, email, role)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)), lower(new.email), r);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- only admins change roles; the owner always stays admin ----------
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare owner text := (select value from private.settings where key = 'owner_email');
begin
  if new.email <> old.email then raise exception 'Email cannot be changed here.'; end if;
  if new.role <> old.role then
    if old.email = owner and new.role <> 'admin' then raise exception 'The owner account always stays admin.'; end if;
    if auth.uid() is not null and not public.is_admin() and not (old.email = owner and public.my_email() = owner and new.role = 'admin'
                                       and current_setting('eventx.claiming', true) = 'yes') then
      raise exception 'Only an admin can change roles.';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile();

-- ---------- the owner claims admin with the private setup code ----------
create or replace function public.claim_admin(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare s text; h text;
begin
  if auth.uid() is null then return false; end if;
  if public.my_email() <> (select value from private.settings where key = 'owner_email') then return false; end if;
  select split_part(value, ' ', 1), split_part(value, ' ', 2) into s, h from private.settings where key = 'admin_code';
  if h is null or encode(extensions.digest(s || trim(p_code), 'sha256'), 'hex') <> h then return false; end if;
  perform set_config('eventx.claiming', 'yes', true);
  update public.profiles set role = 'admin' where id = auth.uid();
  return true;
end $$;

-- =====================================================================
-- MILESTONE 1: venues, events, resources, allocations
-- =====================================================================
create sequence public.venue_seq;
create sequence public.event_seq;
create sequence public.resource_seq;
create sequence public.allocation_seq;

create table public.venues (
  id            text primary key default ('V' || lpad(nextval('public.venue_seq')::text, 3, '0')),
  name          text not null unique,
  location      text not null,
  capacity      int  not null check (capacity > 0),
  availability  text not null default 'Available' check (availability in ('Available','Booked','Maintenance')),
  cost_per_day  numeric(12,2) not null default 0 check (cost_per_day >= 0)
);

create table public.events (
  id                  text primary key default ('E' || lpad(nextval('public.event_seq')::text, 3, '0')),
  name                text not null unique,
  type                text not null,
  event_date          date not null,
  start_time          time not null,
  end_time            time not null,
  venue_id            text not null references public.venues(id),
  expected_attendees  int  not null check (expected_attendees > 0),
  budget              numeric(12,2) not null default 0 check (budget >= 0),
  status              text not null default 'Planned' check (status in ('Planned','Confirmed','Completed','Cancelled')),
  description         text not null default '',
  check (end_time > start_time)
);

create table public.resources (
  id        text primary key default ('R' || lpad(nextval('public.resource_seq')::text, 3, '0')),
  name      text not null unique,
  type      text not null,
  quantity  int  not null check (quantity >= 0),
  status    text not null default 'Available' check (status in ('Available','Maintenance'))
);

create table public.resource_allocations (
  id           text primary key default ('A' || lpad(nextval('public.allocation_seq')::text, 3, '0')),
  event_id     text not null references public.events(id) on delete cascade,
  resource_id  text not null references public.resources(id),
  quantity     int  not null check (quantity > 0),
  unique (event_id, resource_id)
);

-- Day 2 + Day 4 rules, enforced by the database as well as the website
create or replace function public.check_event_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record; c record;
begin
  select * into v from public.venues where id = new.venue_id;
  if new.expected_attendees > v.capacity then
    raise exception 'Selected venue does not have sufficient capacity.';
  end if;
  if new.status <> 'Cancelled' then
    select * into c from public.events e
     where e.venue_id = new.venue_id and e.event_date = new.event_date and e.id <> new.id
       and e.status <> 'Cancelled' and e.start_time < new.end_time and new.start_time < e.end_time
     limit 1;
    if found then
      raise exception 'Venue Conflict: % is already booked during this time.', v.name;
    end if;
  end if;
  return new;
end $$;
create trigger events_rules before insert or update on public.events for each row execute function public.check_event_rules();

-- =====================================================================
-- MILESTONE 2 · Day 1–3: registrations, tickets, attendance
-- =====================================================================
create sequence public.ticket_seq start 1001;

create table public.registrations (
  id             bigint generated always as identity primary key,
  ticket_id      text not null unique default ('EVT' || nextval('public.ticket_seq')),   -- Day 2: EVT1001
  event_id       text not null references public.events(id) on delete cascade,
  user_id        uuid references auth.users(id) on delete set null,
  full_name      text not null check (length(trim(full_name)) >= 2),
  email          text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone          text not null check (phone ~ '^[6-9][0-9]{9}$'),
  category       text not null check (category in ('General','VIP','Guest','Speaker','Sponsor','Volunteer')),
  status         text not null default 'Registered' check (status in ('Registered','Cancelled')),
  registered_at  timestamptz not null default now(),
  registered_by  text not null default '',
  cancelled_at   timestamptz,
  checked_in_at  timestamptz,
  checked_in_by  text
);
-- Day 1: one active registration per email (and per phone) for each event
create unique index registrations_one_email on public.registrations (event_id, lower(email)) where status = 'Registered';
create unique index registrations_one_phone on public.registrations (event_id, phone)        where status = 'Registered';

create or replace function public.check_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
declare e record; v record; n int;
begin
  new.email := lower(trim(new.email));
  new.phone := right(regexp_replace(new.phone, '\D', '', 'g'), 10);
  if tg_op = 'INSERT' or (old.status = 'Cancelled' and new.status = 'Registered') then
    select * into e from public.events where id = new.event_id;
    if e.status in ('Cancelled','Completed') or e.event_date < current_date then
      raise exception 'Registration is closed for this event.';
    end if;
    select * into v from public.venues where id = e.venue_id;
    select count(*) into n from public.registrations where event_id = new.event_id and status = 'Registered' and id <> coalesce(new.id, -1);
    if n >= v.capacity then raise exception 'This event is full (% seats).', v.capacity; end if;
  end if;
  -- signed-in users who are not staff may only cancel their own active registration
  -- (auth.uid() is null only for trusted server work such as the Supabase dashboard)
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_staff() then
    if new.ticket_id <> old.ticket_id or new.event_id <> old.event_id or new.email <> old.email
       or new.phone <> old.phone or new.category <> old.category or new.full_name <> old.full_name
       or new.checked_in_at is distinct from old.checked_in_at
       or not (old.status = 'Registered' and new.status = 'Cancelled' and old.checked_in_at is null) then
      raise exception 'You can only cancel your own registration before check-in.';
    end if;
  end if;
  if tg_op = 'UPDATE' and new.status = 'Cancelled' and old.status <> 'Cancelled' then new.cancelled_at := now(); end if;
  if tg_op = 'UPDATE' and new.status = 'Registered' and old.status = 'Cancelled' then new.cancelled_at := null; end if;
  return new;
end $$;
create trigger registrations_rules before insert or update on public.registrations for each row execute function public.check_registration();

-- Day 2 + 3: verify a ticket, and check it in (staff only; one check-in per ticket)
create or replace function public.check_in(p_ticket text, p_event text default null, p_mark boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r record; e record; v record; info jsonb;
begin
  if not public.is_staff() then return jsonb_build_object('result', 'forbidden'); end if;
  select * into r from public.registrations where upper(ticket_id) = upper(trim(p_ticket)) for update;
  if not found then return jsonb_build_object('result', 'invalid', 'ticket_id', upper(trim(p_ticket))); end if;
  select * into e from public.events where id = r.event_id;
  select * into v from public.venues where id = e.venue_id;
  info := jsonb_build_object('ticket_id', r.ticket_id, 'full_name', r.full_name, 'email', r.email, 'category', r.category,
          'event_id', e.id, 'event_name', e.name, 'event_date', e.event_date, 'start_time', e.start_time, 'venue', v.name,
          'status', r.status, 'checked_in_at', r.checked_in_at, 'checked_in_by', r.checked_in_by, 'registration_id', r.id);
  if r.status = 'Cancelled' then return info || jsonb_build_object('result', 'cancelled'); end if;
  if p_event is not null and p_event <> '' and r.event_id <> p_event then return info || jsonb_build_object('result', 'wrong_event'); end if;
  if r.checked_in_at is not null then return info || jsonb_build_object('result', 'already'); end if;
  if not p_mark then return info || jsonb_build_object('result', 'valid'); end if;
  update public.registrations set checked_in_at = now(), checked_in_by = public.my_email() where id = r.id
    returning checked_in_at, checked_in_by into r.checked_in_at, r.checked_in_by;
  return info || jsonb_build_object('result', 'checked_in', 'checked_in_at', r.checked_in_at, 'checked_in_by', r.checked_in_by);
end $$;

-- =====================================================================
-- MILESTONE 2 · Day 4: vendors, contracts, assignments, notifications
-- =====================================================================
create sequence public.vendor_seq;
create sequence public.contract_seq;

create table public.vendors (
  id               text primary key default ('VND' || lpad(nextval('public.vendor_seq')::text, 3, '0')),
  company_name     text not null check (length(trim(company_name)) >= 2),
  contact_person   text not null,
  email            text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone            text not null,
  address          text not null default '',
  services         text[] not null default '{}',
  document_url     text not null default '',
  status           text not null default 'Pending' check (status in ('Pending','Active','Rejected','Inactive')),
  user_id          uuid references auth.users(id) on delete set null,
  contract_id      text unique,
  contract_start   date,
  contract_end     date,
  payment_terms    text not null default '',
  contract_value   numeric(12,2) not null default 0 check (contract_value >= 0),
  auto_renew       boolean not null default false,
  contract_status  text not null default 'Not started' check (contract_status in ('Not started','Draft','Active','Expired','Terminated')),
  created_at       timestamptz not null default now(),
  check (contract_end is null or contract_start is null or contract_end >= contract_start)
);

create or replace function public.check_vendor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.email := lower(trim(new.email));
  if new.contract_start is not null and new.contract_id is null then
    new.contract_id := 'CNT-' || extract(year from new.contract_start)::int || '-' || lpad(nextval('public.contract_seq')::text, 3, '0');
  end if;
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_staff() then
    -- vendors edit their own business details; approval and contract stay with the organizers
    if new.status <> old.status or new.email <> old.email or new.contract_id is distinct from old.contract_id
       or new.contract_start is distinct from old.contract_start or new.contract_end is distinct from old.contract_end
       or new.payment_terms <> old.payment_terms or new.contract_value <> old.contract_value
       or new.auto_renew <> old.auto_renew or new.contract_status <> old.contract_status then
      raise exception 'Only organizers can change approval and contract details.';
    end if;
  end if;
  return new;
end $$;
create trigger vendors_rules before insert or update on public.vendors for each row execute function public.check_vendor();

create table public.vendor_assignments (
  id              bigint generated always as identity primary key,
  vendor_id       text not null references public.vendors(id) on delete cascade,
  event_id        text not null references public.events(id) on delete cascade,
  service         text not null,
  agreed_cost     numeric(12,2) not null default 0 check (agreed_cost >= 0),
  payment_status  text not null default 'Pending' check (payment_status in ('Pending','Paid')),
  notes           text not null default '',
  created_at      timestamptz not null default now(),
  unique (vendor_id, event_id)
);

create or replace function public.check_assignment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select status from public.vendors where id = new.vendor_id) <> 'Active' then
    raise exception 'Only approved (Active) vendors can be assigned to events.';
  end if;
  return new;
end $$;
create trigger assignments_rules before insert or update on public.vendor_assignments for each row execute function public.check_assignment();

create table public.notifications (
  id          bigint generated always as identity primary key,
  to_email    text not null,
  title       text not null,
  body        text not null default '',
  kind        text not null default 'info',
  is_read     boolean not null default false,
  created_at  timestamptz not null default now(),
  created_by  text not null default ''
);

create table public.activity (
  id    bigint generated always as identity primary key,
  at    timestamptz not null default now(),
  kind  text not null,
  text  text not null
);

-- =====================================================================
-- ROW LEVEL SECURITY: who can read and change each table
-- =====================================================================
alter table public.profiles             enable row level security;
alter table public.invites              enable row level security;
alter table public.venues               enable row level security;
alter table public.events               enable row level security;
alter table public.resources            enable row level security;
alter table public.resource_allocations enable row level security;
alter table public.registrations        enable row level security;
alter table public.vendors              enable row level security;
alter table public.vendor_assignments   enable row level security;
alter table public.notifications        enable row level security;
alter table public.activity             enable row level security;

-- accounts
create policy "own profile or admin"   on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "edit own profile/admin" on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin());
create policy "admin removes"          on public.profiles for delete to authenticated using (public.is_admin());
create policy "admin manages invites"  on public.invites  for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- Milestone 1: everyone signed in can view; admins manage venues/resources; organizers manage events/allocations
create policy "members view venues"    on public.venues    for select to authenticated using (public.is_member());
create policy "admin edits venues"     on public.venues    for all    to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "members view resources" on public.resources for select to authenticated using (public.is_member());
create policy "admin edits resources"  on public.resources for all    to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "members view events"    on public.events    for select to authenticated using (public.is_member());
create policy "staff edit events"      on public.events    for all    to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "members view allocations" on public.resource_allocations for select to authenticated using (public.is_member());
create policy "staff edit allocations"   on public.resource_allocations for all    to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff view activity"    on public.activity  for select to authenticated using (public.is_staff());
create policy "staff log activity"     on public.activity  for insert to authenticated with check (public.is_staff());

-- registrations: staff see all; attendees see and cancel their own
create policy "view registrations" on public.registrations for select to authenticated
  using (public.is_staff() or user_id = auth.uid() or email = public.my_email());
create policy "register" on public.registrations for insert to authenticated
  with check (public.is_staff()
    or (public.is_member() and user_id = auth.uid() and email = public.my_email()
        and status = 'Registered' and checked_in_at is null and category in ('General','Guest','Volunteer')));
create policy "update registrations" on public.registrations for update to authenticated
  using (public.is_staff() or user_id = auth.uid() or email = public.my_email());
create policy "staff delete registrations" on public.registrations for delete to authenticated using (public.is_staff());

-- vendors: staff manage all; a vendor account sees and edits its own business profile
create policy "view vendors" on public.vendors for select to authenticated using (public.is_staff() or email = public.my_email());
create policy "add vendor" on public.vendors for insert to authenticated
  with check (public.is_staff()
    or (public.my_role() = 'vendor' and email = public.my_email() and user_id = auth.uid()
        and status = 'Pending' and contract_id is null and contract_start is null and contract_status = 'Not started'));
create policy "edit vendor" on public.vendors for update to authenticated using (public.is_staff() or email = public.my_email());
create policy "staff delete vendor" on public.vendors for delete to authenticated using (public.is_staff());

create policy "view assignments" on public.vendor_assignments for select to authenticated
  using (public.is_staff() or vendor_id in (select id from public.vendors where email = public.my_email()));
create policy "staff manage assignments" on public.vendor_assignments for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- notifications: you see your own; staff can see and send all
create policy "view notifications" on public.notifications for select to authenticated using (public.is_staff() or lower(to_email) = public.my_email());
create policy "send notifications" on public.notifications for insert to authenticated with check (public.is_staff() or lower(to_email) = public.my_email());
create policy "mark read" on public.notifications for update to authenticated using (lower(to_email) = public.my_email() or public.is_staff());
create policy "delete own notifications" on public.notifications for delete to authenticated using (lower(to_email) = public.my_email() or public.is_staff());

-- the website talks to the database as "authenticated" (signed in); nothing is open to signed-out visitors
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.check_in(text, text, boolean), public.claim_admin(text) to authenticated;
revoke execute on function public.check_in(text, text, boolean), public.claim_admin(text) from anon, public;
-- trigger functions are never called directly; role helpers only by signed-in users (inside the rules)
revoke execute on function public.check_assignment(), public.check_event_rules(), public.check_registration(),
  public.check_vendor(), public.guard_profile(), public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.my_role(), public.is_admin(), public.is_staff(), public.is_member(), public.my_email() from public, anon;
grant execute on function public.my_role(), public.is_admin(), public.is_staff(), public.is_member(), public.my_email() to authenticated;

-- live updates for the website
alter publication supabase_realtime add table public.events, public.venues, public.resources, public.resource_allocations,
  public.registrations, public.vendors, public.vendor_assignments, public.notifications, public.activity, public.profiles;

-- private settings are added separately (not in this file):
--   insert into private.settings values ('owner_email', '<owner email>'), ('admin_code', '<salt> <sha256(salt || code)>');
