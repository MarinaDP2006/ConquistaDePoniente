create table if not exists public.world_simulation_state (
  world_id text primary key check (char_length(world_id) between 1 and 80),
  state jsonb not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.world_simulation_state enable row level security;
revoke all on table public.world_simulation_state from anon, authenticated;
grant all on table public.world_simulation_state to service_role;

create or replace function public.touch_world_simulation_state()
returns trigger
language plpgsql
as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists world_simulation_state_touch on public.world_simulation_state;
create trigger world_simulation_state_touch
before update on public.world_simulation_state
for each row execute function public.touch_world_simulation_state();
