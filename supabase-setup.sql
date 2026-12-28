-- REX DINER: Supabase database + sikkerhedsregler
-- Kør hele filen i Supabase -> SQL Editor -> New query.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'pending' check (role in ('owner','staff','pending')),
  created_at timestamptz not null default now()
);
create table if not exists public.site_settings (
  id integer primary key default 1 check (id=1),
  hero_title text not null default 'God mad. God stemning.',
  hero_text text not null default '',
  about_text text not null default '',
  address text not null default '',
  hours text not null default '',
  discord_url text not null default '',
  updated_at timestamptz not null default now()
);
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null check (category in ('burgers','sides','drinks')),
  price text not null default '0',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_rex_staff()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role in ('owner','staff')); $$;
create or replace function public.is_rex_owner()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='owner'); $$;

create or replace function public.rex_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
  insert into public.profiles(id,email,role) values(new.id,new.email,'pending')
  on conflict(id) do update set email=excluded.email;
  return new;
end; $$;
drop trigger if exists rex_auth_user_created on auth.users;
create trigger rex_auth_user_created after insert on auth.users
for each row execute procedure public.rex_new_user();

alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.menu_items enable row level security;
alter table public.job_applications enable row level security;

drop policy if exists "profiles self or owner read" on public.profiles;
create policy "profiles self or owner read" on public.profiles for select to authenticated
using (id=auth.uid() or public.is_rex_owner());
drop policy if exists "owner manages profiles" on public.profiles;
create policy "owner manages profiles" on public.profiles for update to authenticated
using (public.is_rex_owner()) with check (public.is_rex_owner());

drop policy if exists "public reads settings" on public.site_settings;
create policy "public reads settings" on public.site_settings for select to anon,authenticated using (true);
drop policy if exists "staff edits settings" on public.site_settings;
create policy "staff edits settings" on public.site_settings for all to authenticated
using (public.is_rex_staff()) with check (public.is_rex_staff());

drop policy if exists "public reads active menu" on public.menu_items;
create policy "public reads active menu" on public.menu_items for select to anon,authenticated using (active=true or public.is_rex_staff());
drop policy if exists "staff manages menu" on public.menu_items;
create policy "staff manages menu" on public.menu_items for all to authenticated
using (public.is_rex_staff()) with check (public.is_rex_staff());

drop policy if exists "public submits application" on public.job_applications;
create policy "public submits application" on public.job_applications for insert to anon,authenticated with check (true);
drop policy if exists "staff reads applications" on public.job_applications;
create policy "staff reads applications" on public.job_applications for select to authenticated using (public.is_rex_staff());
drop policy if exists "staff updates applications" on public.job_applications;
create policy "staff updates applications" on public.job_applications for update to authenticated using (public.is_rex_staff()) with check (public.is_rex_staff());

insert into public.site_settings(id) values(1) on conflict(id) do nothing;
