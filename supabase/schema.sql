create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 12),
  avatar_url text,
  player_color text not null default '#a7f432' check (player_color ~ '^#[0-9a-fA-F]{6}$'),
  points integer not null default 0 check (points >= 0),
  owned_items text[] not null default '{}',
  equipped_skills jsonb not null default '{"runner":"","tagger":""}'::jsonb,
  economy_updated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists points integer not null default 0 check (points >= 0);
alter table public.profiles add column if not exists owned_items text[] not null default '{}';
alter table public.profiles add column if not exists equipped_skills jsonb not null default '{"runner":"","tagger":""}'::jsonb;
alter table public.profiles add column if not exists economy_updated_at timestamptz not null default now();

create table if not exists public.game_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('practice', 'mission', 'room')),
  role text not null check (role in ('runner', 'tagger')),
  result text not null check (result in ('escaped', 'tagged', 'tagger-time', 'timeout', 'left')),
  score integer not null check (score between 0 and 100000),
  duration_ms integer not null check (duration_ms between 0 and 600000),
  room_code text,
  created_at timestamptz not null default now()
);

create index if not exists game_records_user_created_idx on public.game_records (user_id, created_at desc);
create index if not exists game_records_score_idx on public.game_records (score desc);

alter table public.profiles enable row level security;
alter table public.game_records enable row level security;

drop policy if exists "profiles are readable" on public.profiles;
create policy "profiles are readable" on public.profiles for select using (true);
drop policy if exists "players insert own profile" on public.profiles;
create policy "players insert own profile" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "players update own profile" on public.profiles;
create policy "players update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "players read own records" on public.game_records;
create policy "players read own records" on public.game_records for select using (auth.uid() = user_id);
drop policy if exists "players insert own records" on public.game_records;
create policy "players insert own records" on public.game_records for insert with check (auth.uid() = user_id);

create or replace view public.leaderboard
with (security_barrier = true)
as
select
  p.id as user_id,
  p.nickname,
  p.avatar_url,
  p.player_color,
  max(g.score)::integer as best_score,
  count(g.id)::integer as total_games,
  count(g.id) filter (where g.result = 'escaped')::integer as escapes
from public.profiles p
join public.game_records g on g.user_id = p.id
where g.created_at >= date_trunc('week', now())
group by p.id, p.nickname, p.avatar_url, p.player_color
order by best_score desc, escapes desc, total_games asc
limit 100;

grant select on public.leaderboard to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatar images are public" on storage.objects;
create policy "avatar images are public" on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists "players upload own avatar" on storage.objects;
create policy "players upload own avatar" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "players update own avatar" on storage.objects;
create policy "players update own avatar" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "players delete own avatar" on storage.objects;
create policy "players delete own avatar" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
