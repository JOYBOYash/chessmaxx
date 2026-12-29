-- Chess Maxx Online PvP Schema for Supabase (Postgres + Realtime)
-- Applied to project: chess-maxx (tvdajevjfrtgvcztyqbn)

create table if not exists public.pvp_rooms (
  code text primary key check (code ~ '^[A-Z2-9]{6}$'),
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  seq integer not null default 1 check (seq >= 1),
  time_control text not null default '5+0',
  base_ms integer not null default 300000 check (base_ms >= 0),
  increment_ms integer not null default 0 check (increment_ms >= 0),
  host_color text not null default 'w' check (host_color in ('w', 'b')),
  host jsonb not null,
  guest jsonb,
  fen text not null,
  moves jsonb not null default '[]'::jsonb,
  turn text not null default 'w' check (turn in ('w', 'b')),
  white_time_ms integer not null default 300000 check (white_time_ms >= 0),
  black_time_ms integer not null default 300000 check (black_time_ms >= 0),
  turn_started_at bigint,
  draw_offer jsonb,
  winner text check (winner in ('w', 'b')),
  end_reason text check (end_reason is null or end_reason in ('checkmate', 'resign', 'draw', 'timeout', 'agreement')),
  rematch_votes jsonb not null default '{"host":false,"guest":false}'::jsonb,
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists pvp_rooms_updated_at_idx on public.pvp_rooms (updated_at desc);

-- Explicit Data API grants (required when newly created tables are not auto-exposed)
grant select, insert, update on public.pvp_rooms to anon, authenticated;

alter table public.pvp_rooms enable row level security;

-- NOTE: Open policies enable zero-login room play for alpha v.a.x.
-- Before public scale launch, enable Supabase Anonymous Auth and restrict
-- updates using (select auth.uid()) against host->>'id' and guest->>'id'
-- (plus server-side Edge Function move validation).
drop policy if exists "pvp_rooms_select_all" on public.pvp_rooms;
create policy "pvp_rooms_select_all"
  on public.pvp_rooms for select
  to anon, authenticated
  using (true);

drop policy if exists "pvp_rooms_insert_all" on public.pvp_rooms;
create policy "pvp_rooms_insert_all"
  on public.pvp_rooms for insert
  to anon, authenticated
  with check (status = 'waiting' and seq = 1);

drop policy if exists "pvp_rooms_update_all" on public.pvp_rooms;
create policy "pvp_rooms_update_all"
  on public.pvp_rooms for update
  to anon, authenticated
  using (true)
  with check (seq >= 1);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'pvp_rooms'
  ) then
    alter publication supabase_realtime add table public.pvp_rooms;
  end if;
end $$;
