-- ---------- The table that stores every ornament ----------
create table public.ornaments (
  id bigint generated always as identity primary key,
  type text not null check (type in ('red', 'gold', 'blue', 'bell', 'candy', 'gift', 'flake')),
  x smallint not null check (x between 0 and 400),
  y smallint not null check (y between 0 and 500),
  name text not null check (char_length(trim(name)) between 1 and 30),
  message text not null check (char_length(trim(message)) between 1 and 200),
  created_at timestamptz not null default now()
);

-- ---------- Visitors can add ornaments, but can't read the table directly ----------
alter table public.ornaments enable row level security;

grant insert on public.ornaments to anon;

create policy "anyone can hang an ornament"
on public.ornaments for insert to anon
with check (true);

create view public.tree_ornaments as
select
  id,
  type,
  x,
  y,
  name,
  created_at,
  now() >= make_timestamptz(
    extract(year from created_at at time zone 'Asia/Kolkata')::int, 12, 25, 0, 0, 0, 'Asia/Kolkata'
  ) as is_open,
  case
    when now() >= make_timestamptz(
      extract(year from created_at at time zone 'Asia/Kolkata')::int, 12, 25, 0, 0, 0, 'Asia/Kolkata'
    ) then message
  end as message
from public.ornaments;

grant select on public.tree_ornaments to anon;