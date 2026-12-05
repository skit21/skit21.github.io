-- Run this in the Supabase SQL Editor before connecting the app.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default 'Your Name',
  bio text not null default '',
  avatar_url text not null default '',
  background text not null default '#171326',
  accent text not null default '#c49cff',
  font text not null default 'Space Grotesk',
  links jsonb not null default '[]'::jsonb,
  songs jsonb not null default '[]'::jsonb,
  discord_name text not null default '',
  discord_server text not null default '',
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_username_idx on public.profiles(username);
alter table public.profiles enable row level security;
drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable" on public.profiles for select using (true);
drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- NOTE: Never let the browser set is_premium in production. Move premium status to a
-- server-controlled table/column and update it only from a verified payment webhook.
