-- MYSTERY MATCH: private conversations, safety actions and mutual identity reveal
alter table public.blind_intro_pairs
  add column if not exists reveal_a boolean not null default false,
  add column if not exists reveal_b boolean not null default false,
  add column if not exists reveal_label_a text,
  add column if not exists reveal_label_b text;

create table if not exists public.blind_intro_messages (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.blind_intro_pairs(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_alias text not null,
  body text not null check (char_length(trim(body)) between 1 and 1200),
  created_at timestamptz not null default now()
);
create index if not exists blind_intro_messages_pair_time_idx on public.blind_intro_messages(pair_id,created_at desc);

create table if not exists public.blind_intro_message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.blind_intro_messages(id) on delete cascade,
  pair_id uuid not null references public.blind_intro_pairs(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('harassment','personal_information','sexual_content','spam','threats','other')),
  details text check (char_length(coalesce(details,'')) <= 500),
  created_at timestamptz not null default now(),
  unique(message_id,reporter_id)
);
create table if not exists public.blind_intro_user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(blocker_id,blocked_id),
  check(blocker_id <> blocked_id)
);
create table if not exists public.blind_intro_blocks (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.blind_intro_pairs(id) on delete cascade,
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(pair_id,blocker_id),
  check(blocker_id <> blocked_id)
);

alter table public.blind_intro_messages enable row level security;
alter table public.blind_intro_message_reports enable row level security;
alter table public.blind_intro_blocks enable row level security;
alter table public.blind_intro_user_blocks enable row level security;
revoke all on public.blind_intro_messages from anon,authenticated;
revoke all on public.blind_intro_message_reports from anon,authenticated;
revoke all on public.blind_intro_blocks from anon,authenticated;
revoke all on public.blind_intro_user_blocks from anon,authenticated;

create or replace function public.guard_blind_intro_message()
returns trigger language plpgsql security definer set search_path=public as $$
declare n integer; last_at timestamptz; p public.blind_intro_pairs%rowtype;
begin
  select * into p from public.blind_intro_pairs where id=new.pair_id;
  if p.id is null or p.status <> 'mutual' or p.expires_at <= now()
     or (new.sender_id <> p.user_a and new.sender_id <> p.user_b) then
    raise exception 'This conversation is not available.';
  end if;
  if exists(select 1 from public.blind_intro_blocks b where b.pair_id=p.id) then
    raise exception 'This conversation has been closed.';
  end if;
  select count(*),max(created_at) into n,last_at from public.blind_intro_messages
    where sender_id=new.sender_id and created_at > now()-interval '1 minute';
  if n>=20 then raise exception 'Message limit reached. Please pause for a moment.'; end if;
  if last_at is not null and last_at>now()-interval '2 seconds' then
    raise exception 'Please wait before sending another message.';
  end if;
  return new;
end;
$$;
drop trigger if exists blind_intro_message_guard on public.blind_intro_messages;
create trigger blind_intro_message_guard before insert on public.blind_intro_messages
for each row execute function public.guard_blind_intro_message();

grant usage on schema public to service_role;
grant all on public.blind_intro_messages to service_role;
grant all on public.blind_intro_message_reports to service_role;
grant all on public.blind_intro_blocks to service_role;
grant all on public.blind_intro_user_blocks to service_role;
grant update on public.blind_intro_pairs to service_role;
