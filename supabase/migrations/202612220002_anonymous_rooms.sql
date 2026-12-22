-- MYSTERY MATCH: pseudonymous campus conversation rooms
create table if not exists public.anonymous_room_messages (
  id uuid primary key default gen_random_uuid(),
  room_key text not null check (room_key in ('after-hours','overthinking-club','creative-chaos','study-break')),
  user_id uuid not null references auth.users(id) on delete cascade,
  alias text not null check (char_length(alias) between 2 and 24),
  body text not null check (char_length(trim(body)) between 1 and 600),
  created_at timestamptz not null default now()
);

create index if not exists anonymous_room_messages_room_time_idx
  on public.anonymous_room_messages (room_key, created_at desc);
create index if not exists anonymous_room_messages_user_time_idx
  on public.anonymous_room_messages (user_id, created_at desc);

create table if not exists public.anonymous_room_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.anonymous_room_messages(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('harassment','personal_information','sexual_content','spam','other')),
  details text check (char_length(coalesce(details,'')) <= 500),
  created_at timestamptz not null default now(),
  unique (message_id, reporter_id)
);

alter table public.anonymous_room_messages enable row level security;
alter table public.anonymous_room_reports enable row level security;

drop policy if exists "Verified students read same-campus room messages" on public.anonymous_room_messages;
create policy "Verified students read same-campus room messages"
on public.anonymous_room_messages for select to authenticated
using (
  exists (
    select 1 from public.student_profiles viewer
    join public.student_profiles author on author.user_id = anonymous_room_messages.user_id
    where viewer.user_id = auth.uid()
      and viewer.campus_verified_at is not null
      and author.campus_verified_at is not null
      and viewer.campus_domain = author.campus_domain
  )
);

drop policy if exists "Verified students send pseudonymous room messages" on public.anonymous_room_messages;
create policy "Verified students send pseudonymous room messages"
on public.anonymous_room_messages for insert to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.student_profiles p
    where p.user_id = auth.uid()
      and p.campus_verified_at is not null
      and p.alias = anonymous_room_messages.alias
  )
);

drop policy if exists "Students can report room messages" on public.anonymous_room_reports;
create policy "Students can report room messages"
on public.anonymous_room_reports for insert to authenticated
with check (
  auth.uid() = reporter_id
  and exists (
    select 1 from public.student_profiles p
    where p.user_id = auth.uid() and p.campus_verified_at is not null
  )
);

grant select, insert on public.anonymous_room_messages to authenticated;
grant insert on public.anonymous_room_reports to authenticated;

create or replace function public.guard_anonymous_room_message_rate()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  recent_count integer;
  last_sent timestamptz;
begin
  select count(*), max(created_at) into recent_count, last_sent
  from public.anonymous_room_messages
  where user_id = new.user_id
    and created_at > now() - interval '1 minute';
  if recent_count >= 12 then
    raise exception 'Message limit reached. Take a short pause before sending again.';
  end if;
  if last_sent is not null and last_sent > now() - interval '2 seconds' then
    raise exception 'Please wait a moment before sending another message.';
  end if;
  return new;
end;
$$;

drop trigger if exists anonymous_room_message_rate_guard on public.anonymous_room_messages;
create trigger anonymous_room_message_rate_guard
before insert on public.anonymous_room_messages
for each row execute function public.guard_anonymous_room_message_rate();
