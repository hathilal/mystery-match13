-- MYSTERY MATCH: private story matching foundation
create extension if not exists pgcrypto;

create table if not exists public.campus_domains (
  domain text primary key check (domain = lower(domain)),
  institution_name text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  alias text not null check (char_length(alias) between 2 and 24),
  campus_domain text not null references public.campus_domains(domain),
  campus_verified_at timestamptz,
  matching_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  story_text text not null check (char_length(trim(story_text)) between 120 and 5000),
  story_version integer not null default 1,
  submitted_at timestamptz,
  matching_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.story_matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  score smallint not null check (score between 0 and 100),
  explanation jsonb not null default '{}'::jsonb,
  status_a text not null default 'pending' check (status_a in ('pending','accepted','declined')),
  status_b text not null default 'pending' check (status_b in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_a <> user_b),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create index if not exists student_profiles_eligible_idx
  on public.student_profiles (campus_domain, campus_verified_at)
  where matching_enabled = true;
create index if not exists student_stories_submitted_idx
  on public.student_stories (submitted_at)
  where submitted_at is not null and matching_consent_at is not null;

alter table public.campus_domains enable row level security;
alter table public.student_profiles enable row level security;
alter table public.student_stories enable row level security;
alter table public.story_matches enable row level security;

-- Domain allowlist is readable for signup checks, but only service/admin roles may modify it.
drop policy if exists "Anyone can read enabled campus domains" on public.campus_domains;
create policy "Anyone can read enabled campus domains" on public.campus_domains
  for select using (enabled = true);

drop policy if exists "Students can read own profile" on public.student_profiles;
create policy "Students can read own profile" on public.student_profiles
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Students can create own unverified profile" on public.student_profiles;
create policy "Students can create own unverified profile" on public.student_profiles
  for insert to authenticated with check (auth.uid() = user_id and campus_verified_at is null);
drop policy if exists "Students can update own profile" on public.student_profiles;
create policy "Students can update own profile" on public.student_profiles
  for update to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and campus_verified_at is null);

drop policy if exists "Students can read own story" on public.student_stories;
create policy "Students can read own story" on public.student_stories
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Students can create own story" on public.student_stories;
create policy "Students can create own story" on public.student_stories
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Students can update own story" on public.student_stories;
create policy "Students can update own story" on public.student_stories
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Students can read own match records" on public.story_matches;
create policy "Students can read own match records" on public.story_matches
  for select to authenticated using (auth.uid() = user_a or auth.uid() = user_b);
-- Match decisions are deliberately server-only. No client insert/update policy.

grant select on public.campus_domains to anon, authenticated;
grant select, insert, update on public.student_profiles to authenticated;
grant select, insert, update on public.student_stories to authenticated;
grant select on public.story_matches to authenticated;
