-- Persistent save storage for Conquista de Poniente.
-- The game server authenticates requests and hashes opaque browser tokens.
-- Client roles receive no table privileges; only the server-side secret key is used.

create table if not exists public.player_profiles (
  token_hash text primary key
    check (token_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_saves (
  token_hash text primary key
    references public.player_profiles(token_hash) on delete cascade,
  version smallint not null default 1 check (version = 1),
  payload jsonb not null default '{"partidas":{}}'::jsonb
    check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.player_profiles enable row level security;
alter table public.player_saves enable row level security;

revoke all on table public.player_profiles from anon, authenticated;
revoke all on table public.player_saves from anon, authenticated;
grant all on table public.player_profiles to service_role;
grant all on table public.player_saves to service_role;
