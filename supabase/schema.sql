-- PriviWish v2 initial schema
-- Run this in the Supabase SQL Editor. Row Level Security is enabled for every user-owned table.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'A little reminder…' check (char_length(title) <= 70),
  message text not null check (char_length(message) between 1 and 3000),
  theme text not null default 'blush' check (theme in ('blush','sunset','midnight','garden')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  slug text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz
);

create index if not exists wishes_owner_created_idx on public.wishes(owner_id, created_at desc);
create index if not exists wishes_slug_idx on public.wishes(slug) where slug is not null;

alter table public.profiles enable row level security;
alter table public.wishes enable row level security;

create policy "Profiles can be read by owner"
  on public.profiles for select
  using (auth.uid() = id);
create policy "Profiles can be created by owner"
  on public.profiles for insert
  with check (auth.uid() = id);
create policy "Profiles can be updated by owner"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Owners can read their wishes"
  on public.wishes for select
  using (auth.uid() = owner_id);
create policy "Owners can create their wishes"
  on public.wishes for insert
  with check (auth.uid() = owner_id);
create policy "Owners can update their wishes"
  on public.wishes for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);
create policy "Owners can delete their wishes"
  on public.wishes for delete
  using (auth.uid() = owner_id);

-- Public recipient reads will be added through a narrowly scoped Edge Function
-- or a separate RPC that returns only published wish fields. Do not expose
-- the wishes table to anon users with a broad SELECT policy.
