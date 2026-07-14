-- Run this in the Supabase SQL Editor (Project -> SQL Editor -> New query)
-- once, right after creating the project.

-- One row per user, created automatically on signup (see trigger below).
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_id text default 'avatar-1',
  country_code text default 'IN',
  quiz_answers jsonb,           -- raw onboarding quiz answers
  onboarding_complete boolean default false,
  created_at timestamptz default now()
);

-- Every time a track is played (see app/api/plays/route.js for the "what
-- counts as a play" rule), one row goes here. This is the raw log that
-- "recently played" and "on repeat" are both computed from.
create table if not exists plays (
  id bigint generated always as identity primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  video_id text not null,
  title text not null,
  artist text not null,
  played_at timestamptz default now()
);
create index if not exists plays_user_time_idx on plays (user_id, played_at desc);

-- Powers the "On Repeat" section: tracks a user has played several times
-- recently. security_invoker means the view respects the RLS policies on
-- the underlying `plays` table rather than bypassing them (Postgres 15+,
-- which Supabase runs).
create or replace view track_play_counts
  with (security_invoker = true) as
select
  user_id,
  video_id,
  title,
  artist,
  count(*) as play_count,
  max(played_at) as last_played_at
from plays
where played_at > now() - interval '30 days'
group by user_id, video_id, title, artist;

-- The "simple ML" part: a per-user, per-artist weight that goes up every
-- time they play that artist, and decays over time so old taste doesn't
-- permanently dominate. This is what app/lib/taste.js reads to build a
-- profile summary for Groq, and what could later drive candidate ranking
-- directly without an LLM call at all.
create table if not exists artist_affinity (
  user_id uuid references profiles(id) on delete cascade not null,
  artist text not null,
  weight real default 0 not null,
  last_played_at timestamptz default now(),
  primary key (user_id, artist)
);

-- --- Row Level Security: every table above only readable/writable by its
-- owning user. Without this, anyone with the anon key could read or write
-- any user's data. ---
alter table profiles enable row level security;
alter table plays enable row level security;
alter table artist_affinity enable row level security;

create policy "profiles: owner read" on profiles for select using (auth.uid() = id);
create policy "profiles: owner update" on profiles for update using (auth.uid() = id);
create policy "profiles: owner insert" on profiles for insert with check (auth.uid() = id);

create policy "plays: owner read" on plays for select using (auth.uid() = user_id);
create policy "plays: owner insert" on plays for insert with check (auth.uid() = user_id);

create policy "affinity: owner read" on artist_affinity for select using (auth.uid() = user_id);
create policy "affinity: owner upsert" on artist_affinity for insert with check (auth.uid() = user_id);
create policy "affinity: owner update" on artist_affinity for update using (auth.uid() = user_id);

-- Auto-create a profiles row whenever someone signs up, so the app never
-- has to handle "user exists in auth.users but has no profile" as a case.
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Upserts an artist-affinity row: +1 weight on a fresh row, or bump the
-- existing weight with mild time-decay so a burst of plays from a year ago
-- doesn't outweigh what someone's actually listening to now. Called from
-- app/api/plays/route.js instead of doing read-modify-write in app code,
-- so concurrent plays can't race each other.
create or replace function bump_artist_affinity(p_user_id uuid, p_artist text)
returns void as $$
begin
  insert into artist_affinity (user_id, artist, weight, last_played_at)
  values (p_user_id, p_artist, 1, now())
  on conflict (user_id, artist)
  do update set
    weight = artist_affinity.weight * exp(
      -extract(epoch from (now() - artist_affinity.last_played_at)) / (30 * 86400.0)
    ) + 1,
    last_played_at = now();
end;
$$ language plpgsql security definer;
