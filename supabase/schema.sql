-- Portfolio site setup. Run this once in the Supabase SQL editor.
--
-- Every object here starts with "portfolio_" so it can live in the same Supabase project as
-- another app without touching that app's tables, functions or triggers.
--
-- What it does:
--   * portfolio_profiles table: name, username (unique), avatar, last-change timestamps
--   * Row Level Security: users can read and update only their own row
--   * Trigger: enforces the 10-day name and 60-day username cooldowns on the server
--   * Trigger: creates a portfolio profile when someone signs up through the portfolio site.
--       Only sign-ups that carry a "username" in their metadata are handled, so accounts created
--       by any other app in the same project are ignored.
--   * portfolio_username_available(): lets the signup form check a username before creating the account

create table if not exists public.portfolio_profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    name text,
    username text,
    avatar_url text,
    name_updated_at timestamptz,
    username_updated_at timestamptz,
    created_at timestamptz not null default now(),
    constraint portfolio_profiles_username_format
        check (username is null or username ~ '^[a-z0-9_]{1,30}$')
);

create unique index if not exists portfolio_profiles_username_key
    on public.portfolio_profiles (username)
    where username is not null;

-- Row Level Security
alter table public.portfolio_profiles enable row level security;

drop policy if exists "Portfolio users can read own profile" on public.portfolio_profiles;
create policy "Portfolio users can read own profile"
    on public.portfolio_profiles for select
    using (auth.uid() = id);

drop policy if exists "Portfolio users can update own profile" on public.portfolio_profiles;
create policy "Portfolio users can update own profile"
    on public.portfolio_profiles for update
    using (auth.uid() = id)
    with check (auth.uid() = id);

-- Cooldowns and tamper protection
create or replace function public.portfolio_enforce_limits()
returns trigger
language plpgsql
set search_path = public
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

drop trigger if exists portfolio_profiles_enforce_limits on public.portfolio_profiles;
create trigger portfolio_profiles_enforce_limits
    before update on public.portfolio_profiles
    for each row execute function public.portfolio_enforce_limits();

-- Create a portfolio profile when someone signs up on the portfolio site.
-- Accounts without a "username" in their metadata (created by other apps) are skipped,
-- so this can never interfere with their sign-ups.
create or replace function public.portfolio_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if new.raw_user_meta_data ? 'username' then
        insert into public.portfolio_profiles (id, name, username)
        values (
            new.id,
            new.raw_user_meta_data ->> 'name',
            nullif(lower(new.raw_user_meta_data ->> 'username'), '')
        )
        on conflict (id) do nothing;
    end if;
    return new;
end;
$$;

drop trigger if exists portfolio_on_auth_user_created on auth.users;
create trigger portfolio_on_auth_user_created
    after insert on auth.users
    for each row execute function public.portfolio_handle_new_user();

-- The trigger function should only run as a trigger, never through the public API
revoke all on function public.portfolio_handle_new_user() from public, anon, authenticated;

-- Username availability check, callable before signup
create or replace function public.portfolio_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select not exists (
        select 1 from public.portfolio_profiles where username = lower(p_username)
    );
$$;

revoke all on function public.portfolio_username_available(text) from public;
grant execute on function public.portfolio_username_available(text) to anon, authenticated;
