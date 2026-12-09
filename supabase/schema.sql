-- Run this once in the Supabase SQL editor (project pazutpfupsfoekknvjgb)
-- BEFORE deploying the code that uses it.
--
-- What it does:
--   * profiles table: name, username (unique), avatar, last-change timestamps
--   * Row Level Security: users can read and update only their own row
--   * Trigger: enforces the 10-day name and 60-day username cooldowns on the server
--   * Trigger: creates a profile automatically when someone signs up
--   * username_available(): lets the signup form check a username before creating the account
--   * Backfills profiles for existing users

create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    name text,
    username text,
    avatar_url text,
    name_updated_at timestamptz,
    username_updated_at timestamptz,
    created_at timestamptz not null default now(),
    constraint profiles_username_format
        check (username is null or username ~ '^[a-z0-9_]{1,30}$')
);

create unique index if not exists profiles_username_key
    on public.profiles (username)
    where username is not null;

-- Row Level Security
alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
    on public.profiles for select
    using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
    on public.profiles for update
    using (auth.uid() = id)
    with check (auth.uid() = id);

-- Cooldowns and tamper protection
create or replace function public.enforce_profile_limits()
returns trigger
language plpgsql
as $$
begin
    new.id := old.id;
    new.created_at := old.created_at;

    if new.name is distinct from old.name then
        if old.name_updated_at is not null
           and now() - old.name_updated_at < interval '10 days' then
            raise exception 'You can only change your name once every 10 days';
        end if;
        new.name_updated_at := now();
    else
        new.name_updated_at := old.name_updated_at;
    end if;

    if new.username is distinct from old.username then
        if old.username_updated_at is not null
           and now() - old.username_updated_at < interval '60 days' then
            raise exception 'You can only change your username once every 60 days';
        end if;
        new.username_updated_at := now();
    else
        new.username_updated_at := old.username_updated_at;
    end if;

    return new;
end;
$$;

drop trigger if exists profiles_enforce_limits on public.profiles;
create trigger profiles_enforce_limits
    before update on public.profiles
    for each row execute function public.enforce_profile_limits();

-- Create a profile on signup, from the metadata sent by the signup form
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, name, username)
    values (
        new.id,
        new.raw_user_meta_data ->> 'name',
        nullif(lower(new.raw_user_meta_data ->> 'username'), '')
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- Username availability check, callable before signup
create or replace function public.username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select not exists (
        select 1 from public.profiles where username = lower(p_username)
    );
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Backfill existing users. If two users share a username, the oldest keeps it
-- and the others get none (they can pick a new one on the profile page).
insert into public.profiles (id, name, username, avatar_url)
select
    u.id,
    u.raw_user_meta_data ->> 'name',
    case
        when u.rn = 1 and u.uname ~ '^[a-z0-9_]{1,30}$' then u.uname
        else null
    end,
    u.raw_user_meta_data ->> 'profile_pic'
from (
    select
        id,
        raw_user_meta_data,
        lower(raw_user_meta_data ->> 'username') as uname,
        row_number() over (
            partition by lower(raw_user_meta_data ->> 'username')
            order by created_at
        ) as rn
    from auth.users
) u
on conflict (id) do nothing;
