-- Run once in the Supabase SQL editor, after adding yourself under Authentication > Users.
-- Everything here is readable only by that one account. Safe to run again.

create table if not exists public.owner (
  user_id uuid primary key references auth.users on delete cascade
);
create table if not exists public.items (
  id text primary key,
  added date not null,
  cat text not null,
  title text not null,
  price text not null default '',
  source text not null,
  url text not null,
  why text not null default '',
  img text not null default ''
);
alter table public.items add column if not exists ratio real; -- photo height / width
create table if not exists public.shops (
  url text primary key,
  name text not null,
  about text not null default '',
  pos int not null default 0
);
create table if not exists public.marks (
  item_id text primary key references public.items on delete cascade,
  v text not null default '' check (v in ('', 'keep', 'bin')),
  note text not null default '' check (length(note) <= 300)
);

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.owner where user_id = auth.uid()) $$;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

alter table public.owner enable row level security;
alter table public.items enable row level security;
alter table public.shops enable row level security;
alter table public.marks enable row level security;

drop policy if exists "owner reads items" on public.items;
create policy "owner reads items" on public.items for select to authenticated using ((select public.is_owner()));
drop policy if exists "owner reads shops" on public.shops;
create policy "owner reads shops" on public.shops for select to authenticated using ((select public.is_owner()));
drop policy if exists "owner reads and writes marks" on public.marks;
create policy "owner reads and writes marks" on public.marks for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

revoke all on public.owner, public.items, public.shops, public.marks from anon, authenticated;
grant select on public.items, public.shops to authenticated;
grant select, insert, update on public.marks to authenticated;
grant all on public.items, public.shops, public.marks to service_role;

-- Photos, in a private bucket.
insert into storage.buckets (id, name, public) values ('picks', 'picks', false) on conflict (id) do nothing;
drop policy if exists "owner reads photos" on storage.objects;
create policy "owner reads photos" on storage.objects for select to authenticated
  using (bucket_id = 'picks' and (select public.is_owner()));

-- The first account becomes the owner. Anyone who signs up later sees nothing.
do $$
begin
  if not exists (select 1 from auth.users) then
    raise exception 'Add yourself under Authentication > Users first, then run this again.';
  end if;
  if not exists (select 1 from public.owner) then
    insert into public.owner select id from auth.users order by created_at limit 1;
  end if;
end $$;
