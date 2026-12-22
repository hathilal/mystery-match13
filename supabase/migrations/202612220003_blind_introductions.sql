-- MYSTERY MATCH: opt-in blind introductions (same-campus, mutual consent)
create table if not exists public.blind_intro_queue (
  user_id uuid primary key references auth.users(id) on delete cascade,
  campus_domain text not null,
  created_at timestamptz not null default now()
);
create index if not exists blind_intro_queue_campus_time_idx on public.blind_intro_queue(campus_domain, created_at);

create table if not exists public.blind_intro_pairs (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  campus_domain text not null,
  alias_a text not null,
  alias_b text not null,
  prompt text not null,
  accepted_a boolean not null default false,
  accepted_b boolean not null default false,
  status text not null default 'pending' check (status in ('pending','mutual','closed','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '15 minutes'),
  check (user_a <> user_b)
);
create index if not exists blind_intro_pairs_user_a_idx on public.blind_intro_pairs(user_a, created_at desc);
create index if not exists blind_intro_pairs_user_b_idx on public.blind_intro_pairs(user_b, created_at desc);

alter table public.blind_intro_queue enable row level security;
alter table public.blind_intro_pairs enable row level security;
revoke all on public.blind_intro_queue from anon, authenticated;
revoke all on public.blind_intro_pairs from anon, authenticated;

create or replace function public.find_blind_intro_partner(p_user_id uuid, p_campus_domain text, p_alias text)
returns table(pair_id uuid, partner_alias text, pair_status text, prompt text)
language plpgsql security definer set search_path = public as $$
declare
  candidate record;
  existing_pair public.blind_intro_pairs%rowtype;
  created_pair public.blind_intro_pairs%rowtype;
  prompts text[] := array[
    'What is a small thing that made your week unexpectedly better?',
    'What is one skill you wish more people took seriously?',
    'What would your ideal completely ordinary day look like?',
    'What is a harmless opinion you will defend forever?',
    'What is something you are curious about but have never tried?'
  ];
  chosen_prompt text;
begin
  perform pg_advisory_xact_lock(hashtext(p_campus_domain));
  update public.blind_intro_pairs set status = 'expired'
    where status in ('pending','mutual') and expires_at < now()
      and (user_a = p_user_id or user_b = p_user_id);
  select * into existing_pair from public.blind_intro_pairs
    where status in ('pending','mutual') and expires_at > now()
      and (user_a = p_user_id or user_b = p_user_id)
    order by created_at desc limit 1;
  if existing_pair.id is not null then
    if existing_pair.user_a = p_user_id then
      return query select existing_pair.id, existing_pair.alias_b, existing_pair.status, existing_pair.prompt;
    else
      return query select existing_pair.id, existing_pair.alias_a, existing_pair.status, existing_pair.prompt;
    end if;
    return;
  end if;
  delete from public.blind_intro_queue where user_id = p_user_id or created_at < now() - interval '15 minutes';

  select q.user_id, p.alias into candidate
  from public.blind_intro_queue q
  join public.student_profiles p on p.user_id = q.user_id
  where q.campus_domain = p_campus_domain and q.user_id <> p_user_id
    and q.created_at > now() - interval '15 minutes'
    and p.campus_verified_at is not null
    and not exists (
      select 1 from public.blind_intro_user_blocks b
      where (b.blocker_id = p_user_id and b.blocked_id = q.user_id)
         or (b.blocker_id = q.user_id and b.blocked_id = p_user_id)
    )
    and not exists (
      select 1 from public.blind_intro_pairs x
      where x.status in ('pending','mutual') and x.expires_at > now()
        and (x.user_a = q.user_id or x.user_b = q.user_id)
    )
  order by q.created_at
  limit 1
  for update of q skip locked;

  if candidate.user_id is null then
    insert into public.blind_intro_queue(user_id,campus_domain) values (p_user_id,p_campus_domain)
    on conflict(user_id) do update set campus_domain=excluded.campus_domain, created_at=now();
    return;
  end if;

  delete from public.blind_intro_queue where user_id = candidate.user_id;
  chosen_prompt := prompts[1 + floor(random() * array_length(prompts,1))::int];
  insert into public.blind_intro_pairs(user_a,user_b,campus_domain,alias_a,alias_b,prompt)
  values (p_user_id,candidate.user_id,p_campus_domain,p_alias,candidate.alias,chosen_prompt)
  returning * into created_pair;
  return query select created_pair.id, created_pair.alias_b, created_pair.status, created_pair.prompt;
end;
$$;
revoke all on function public.find_blind_intro_partner(uuid,text,text) from public, anon, authenticated;
grant execute on function public.find_blind_intro_partner(uuid,text,text) to service_role;
