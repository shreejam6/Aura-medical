-- Aura Medical & Wellness: shared database for the demo.
-- 1. In Supabase, first create your admin user (Authentication > Users > Add user).
-- 2. Paste this whole file into the SQL Editor and choose Run. It is safe to run again.
--
-- Nobody can read or write these tables directly from the website. Everything goes through
-- the functions below: visitors can only see which slots are taken, and only a signed-in
-- admin can read patient details.

create table if not exists public.admins (user_id uuid primary key references auth.users (id) on delete cascade);

create table if not exists public.doctors (
  id text primary key check (id ~ '^[a-z0-9-]{1,80}$'),
  data jsonb not null check (pg_column_size(data) < 600000),
  added_at timestamptz not null default clock_timestamp()
);

create table if not exists public.appointments (
  id text primary key,
  doctor_id text not null references public.doctors (id),
  type text not null check (type in ('clinic', 'video', 'followup')),
  date date not null,
  time text not null check (time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  payment text not null default 'due' check (payment in ('due', 'paid', 'refunded', 'void')),
  fee integer not null check (fee >= 0),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  email text not null check (char_length(email) <= 120 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]{2,}$'),
  age integer not null check (age between 1 and 120),
  reason text not null check (char_length(reason) between 5 and 500),
  created_at timestamptz not null default clock_timestamp()
);
-- The database itself refuses two active bookings for the same doctor, day and time.
create unique index if not exists one_active_booking_per_slot on public.appointments (doctor_id, date, time) where status <> 'cancelled';
create index if not exists appointments_created on public.appointments (created_at);
create index if not exists appointments_phone on public.appointments (phone);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  contact text not null check (char_length(contact) between 5 and 120),
  body text not null check (char_length(body) between 5 and 600),
  created_at timestamptz not null default clock_timestamp()
);
create table if not exists public.subscribers (email text primary key check (char_length(email) <= 120 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]{2,}$'), created_at timestamptz not null default clock_timestamp());
-- Status changes the admin makes to the built-in sample appointments. No personal data.
create table if not exists public.sample_changes (id text primary key check (id ~ '^AUR-[A-Z0-9]{6}$'), status text not null check (status in ('pending', 'confirmed', 'completed', 'cancelled')));

alter table public.admins enable row level security;
alter table public.doctors enable row level security;
alter table public.appointments enable row level security;
alter table public.messages enable row level security;
alter table public.subscribers enable row level security;
alter table public.sample_changes enable row level security;
revoke all on public.admins, public.doctors, public.appointments, public.messages, public.subscribers, public.sample_changes from anon, authenticated;

-- Helpers the website cannot call.
create schema if not exists aura_private;
revoke all on schema aura_private from public, anon, authenticated;

create or replace function aura_private.require_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admins where user_id = (select auth.uid())) then raise exception 'not_admin'; end if;
end $$;

create or replace function aura_private.as_json(a public.appointments) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', a.id, 'doctorId', a.doctor_id, 'type', a.type, 'date', to_char(a.date, 'YYYY-MM-DD'), 'time', a.time,
    'status', a.status, 'payment', a.payment, 'fee', a.fee, 'createdAt', a.created_at, 'source', 'website',
    'patient', jsonb_build_object('name', a.name, 'phone', a.phone, 'email', a.email, 'age', a.age, 'reason', a.reason))
$$;

create or replace function aura_private.next_payment(p_old text, p_status text) returns text language sql immutable set search_path = '' as $$
  select case when p_status = 'completed' then 'paid' when p_status = 'cancelled' then case when p_old in ('paid', 'refunded') then 'refunded' else 'void' end else 'due' end
$$;

-- ---------- What visitors can do ----------

create or replace function public.public_data() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'doctors', coalesce((select jsonb_agg(d.data order by d.added_at, d.id) from public.doctors d), '[]'::jsonb),
    'busy', coalesce((select jsonb_agg(a.doctor_id || '|' || to_char(a.date, 'YYYY-MM-DD') || '|' || a.time order by a.date, a.time, a.doctor_id) from public.appointments a
      where a.status <> 'cancelled' and a.date >= (now() at time zone 'Asia/Kolkata')::date), '[]'::jsonb),
    'changes', coalesce((select jsonb_object_agg(c.id, c.status) from public.sample_changes c), '{}'::jsonb))
$$;

create or replace function public.book_appointment(p_doctor text, p_type text, p_date date, p_time text, p_name text, p_phone text, p_email text, p_age integer, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_doc jsonb;
  v_now timestamp := now() at time zone 'Asia/Kolkata';
  v_fee integer;
  v_bytes bytea;
  v_id text;
  v_row public.appointments;
begin
  select data into v_doc from public.doctors where id = p_doctor;
  if v_doc is null or not coalesce((v_doc ->> 'active')::boolean, false) then raise exception 'doctor_unavailable'; end if;
  if p_date is null or p_time is null or p_date > v_now::date + 60
    or not (v_doc -> 'days') @> to_jsonb(extract(dow from p_date)::integer)
    or not (v_doc -> 'slots') @> to_jsonb(p_time)
    or p_date + p_time::time <= v_now then raise exception 'slot_unavailable'; end if;
  -- Simple limits so a prank can't fill the calendar.
  perform pg_advisory_xact_lock(74201);
  if (select count(*) from public.appointments where phone = p_phone and status in ('pending', 'confirmed') and date >= v_now::date) >= 5 then raise exception 'too_many_for_phone'; end if;
  if (select count(*) from public.appointments where created_at > now() - interval '1 hour') >= 60 then raise exception 'busy_now'; end if;

  v_fee := (v_doc ->> 'fee')::integer;
  if p_type = 'followup' then v_fee := round(v_fee * 0.6); end if;
  loop
    v_bytes := uuid_send(gen_random_uuid());
    select 'AUR-' || string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(v_bytes, i) % 31 + 1, 1), '' order by i) into v_id from generate_series(0, 5) i;
    exit when not exists (select 1 from public.appointments where id = v_id);
  end loop;
  insert into public.appointments (id, doctor_id, type, date, time, fee, name, phone, email, age, reason)
  values (v_id, p_doctor, p_type, p_date, p_time, v_fee, trim(p_name), p_phone, trim(p_email), p_age, trim(p_reason)) returning * into v_row;
  return aura_private.as_json(v_row);
exception
  when unique_violation then raise exception 'slot_taken';
  when check_violation or not_null_violation then raise exception 'bad_details';
end $$;

-- A patient needs both the appointment ID and the mobile number.
create or replace function public.track_booking(p_id text, p_phone text) returns jsonb language sql stable security definer set search_path = '' as $$
  select aura_private.as_json(a) from public.appointments a where a.id = p_id and a.phone = p_phone
$$;

create or replace function public.cancel_booking(p_id text, p_phone text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_row public.appointments;
begin
  update public.appointments a set status = 'cancelled', payment = aura_private.next_payment(a.payment, 'cancelled')
  where a.id = p_id and a.phone = p_phone and a.status in ('pending', 'confirmed') and a.date + a.time::time > now() at time zone 'Asia/Kolkata'
  returning * into v_row;
  if v_row.id is null then raise exception 'cannot_cancel'; end if;
  return aura_private.as_json(v_row);
end $$;

create or replace function public.send_message(p_name text, p_contact text, p_text text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.messages where created_at > now() - interval '1 hour') >= 40 then raise exception 'busy_now'; end if;
  insert into public.messages (name, contact, body) values (trim(p_name), trim(p_contact), trim(p_text));
exception when check_violation or not_null_violation then raise exception 'bad_details';
end $$;

-- Never says whether an address was already on the list.
create or replace function public.join_newsletter(p_email text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.subscribers where created_at > now() - interval '1 hour') >= 40 then raise exception 'busy_now'; end if;
  insert into public.subscribers (email) values (lower(trim(p_email))) on conflict do nothing;
exception when check_violation or not_null_violation then raise exception 'bad_details';
end $$;

-- ---------- What only the admin can do ----------

create or replace function public.admin_data() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform aura_private.require_admin();
  return jsonb_build_object(
    'appointments', coalesce((select jsonb_agg(aura_private.as_json(a) order by a.created_at) from public.appointments a), '[]'::jsonb),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id::text, 'name', m.name, 'contact', m.contact, 'text', m.body, 'at', m.created_at) order by m.created_at desc) from public.messages m), '[]'::jsonb),
    'subscribers', coalesce((select jsonb_agg(s.email order by s.created_at) from public.subscribers s), '[]'::jsonb));
end $$;

create or replace function public.admin_set_status(p_id text, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform aura_private.require_admin();
  update public.appointments a set status = p_status, payment = aura_private.next_payment(a.payment, p_status) where a.id = p_id;
  if not found then raise exception 'not_found'; end if;
exception when unique_violation then raise exception 'slot_taken';
end $$;

create or replace function public.admin_set_sample(p_id text, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform aura_private.require_admin();
  insert into public.sample_changes (id, status) values (p_id, p_status) on conflict (id) do update set status = excluded.status;
end $$;

create or replace function public.admin_delete(p_id text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform aura_private.require_admin();
  delete from public.appointments where id = p_id;
end $$;

create or replace function public.admin_save_doctor(p_data jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform aura_private.require_admin();
  insert into public.doctors (id, data) values (p_data ->> 'id', p_data) on conflict (id) do update set data = excluded.data;
end $$;

revoke execute on all functions in schema aura_private from public, anon, authenticated;
revoke execute on function public.public_data(), public.book_appointment(text, text, date, text, text, text, text, integer, text), public.track_booking(text, text), public.cancel_booking(text, text), public.send_message(text, text, text), public.join_newsletter(text),
  public.admin_data(), public.admin_set_status(text, text), public.admin_set_sample(text, text), public.admin_delete(text), public.admin_save_doctor(jsonb) from public, anon, authenticated;
grant execute on function public.public_data(), public.book_appointment(text, text, date, text, text, text, text, integer, text), public.track_booking(text, text), public.cancel_booking(text, text), public.send_message(text, text, text), public.join_newsletter(text) to anon, authenticated;
grant execute on function public.admin_data(), public.admin_set_status(text, text), public.admin_set_sample(text, text), public.admin_delete(text), public.admin_save_doctor(jsonb) to authenticated;

-- ---------- Starting data ----------

insert into public.doctors (id, data) values
  ('ananya-kulkarni', '{"id":"ananya-kulkarni","name":"Dr. Ananya Kulkarni","specialty":"General Physician","qualifications":"MBBS, MD (General Medicine)","experience":12,"fee":800,"days":[1,2,3,4,5,6],"slots":["09:00","09:30","10:00","10:30","11:00","11:30","12:00","16:00","16:30","17:00","17:30","18:00"],"languages":["English","Marathi","Hindi"],"photo":"/doctors/ananya.jpg","cutout":"/doctors/ananya-cut.webp","bio":"Dr. Kulkarni looks after whole families, often three generations of the same one. She keeps notes on the small things, so you never have to start your story again.","focus":["Preventive health","Diabetes and thyroid","Infections and fever","Family medicine"],"active":true}'),
  ('aarav-mehta', '{"id":"aarav-mehta","name":"Dr. Aarav Mehta","specialty":"Cardiologist","qualifications":"MBBS, MD, DM (Cardiology)","experience":21,"fee":1500,"days":[1,2,3,4,5],"slots":["10:00","10:30","11:00","11:30","12:00","12:30","17:00","17:30","18:00","18:30","19:00"],"languages":["English","Hindi","Gujarati"],"photo":"/doctors/aarav.jpg","cutout":"/doctors/aarav-cut.webp","bio":"Dr. Mehta spends the first ten minutes of every visit listening. He draws what is happening in your heart on paper, and you take the drawing home.","focus":["Preventive cardiology","Hypertension","Heart rhythm","Post-procedure care"],"active":true}'),
  ('priya-sharma', '{"id":"priya-sharma","name":"Dr. Priya Sharma","specialty":"Dermatologist","qualifications":"MBBS, MD (Dermatology)","experience":10,"fee":1200,"days":[1,2,4,5,6],"slots":["11:00","11:30","12:00","12:30","13:00","13:30","16:30","17:00","17:30","18:00","18:30"],"languages":["English","Hindi","Punjabi"],"photo":"/doctors/priya.jpg","cutout":"/doctors/priya-cut.webp","bio":"Dr. Sharma believes most skin routines are too long. Expect a short plan, honest timelines and a check-in to see what is working.","focus":["Acne and scarring","Pigmentation","Hair and scalp","Skin cancer screening"],"active":true}'),
  ('rohan-desai', '{"id":"rohan-desai","name":"Dr. Rohan Desai","specialty":"Orthopedic Specialist","qualifications":"MBBS, MS (Orthopedics)","experience":16,"fee":1300,"days":[1,3,4,5,6],"slots":["09:30","10:00","10:30","11:00","11:30","12:00","12:30","17:30","18:00","18:30","19:00","19:30"],"languages":["English","Marathi","Hindi","Gujarati"],"photo":"/doctors/rohan.jpg","cutout":"/doctors/rohan-cut.webp","bio":"A weekend trail runner himself, Dr. Desai treats athletes and desk workers alike. He tries the least invasive option first, every time.","focus":["Knee and hip","Sports injuries","Spine and posture","Joint replacement"],"active":true}')
on conflict (id) do nothing;

-- The first user you created becomes the admin. Later sign-ups never do.
insert into public.admins (user_id) select id from auth.users where not exists (select 1 from public.admins) order by created_at limit 1;

select case when exists (select 1 from public.admins) then 'Ready. Your admin user is set up.' else 'Almost there: create your admin user under Authentication > Users, then run this again.' end as result;
