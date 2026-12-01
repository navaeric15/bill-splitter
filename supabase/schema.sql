-- Run this once in Supabase dashboard → SQL Editor → New query.
-- Creates the table that stores saved splits. Row Level Security makes
-- sure each user can only see, add, and delete their own splits.

create table if not exists public.splits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  label text,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  tax_cents integer not null check (tax_cents >= 0),
  tip_percent numeric not null check (tip_percent >= 0),
  tip_cents integer not null check (tip_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  -- [{ "name": "Alex", "share_cents": 4209 }, ...]
  people jsonb not null
);

create index if not exists splits_user_created_idx
  on public.splits (user_id, created_at desc);

alter table public.splits enable row level security;

drop policy if exists "Users can read their own splits" on public.splits;
create policy "Users can read their own splits"
  on public.splits for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can save their own splits" on public.splits;
create policy "Users can save their own splits"
  on public.splits for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own splits" on public.splits;
create policy "Users can delete their own splits"
  on public.splits for delete
  to authenticated
  using (auth.uid() = user_id);
