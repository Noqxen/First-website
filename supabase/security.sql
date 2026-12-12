-- Run this in the Supabase SQL editor AFTER supabase/schema.sql. It is safe to run more than once.
--
-- What it does:
--   * Adds database rules: name length, no control characters, avatar must be a small base64 image
--   * Locks down permissions: signed-out visitors get no access to portfolio_profiles, and
--     signed-in users can read their own row and change only name, username and avatar_url

begin;

alter table public.portfolio_profiles drop constraint if exists portfolio_profiles_avatar_format;
alter table public.portfolio_profiles add constraint portfolio_profiles_avatar_format
    check (avatar_url is null
           or (char_length(avatar_url) <= 1000000
               and avatar_url ~ '^data:image/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$'));

alter table public.portfolio_profiles drop constraint if exists portfolio_profiles_name_format;
alter table public.portfolio_profiles add constraint portfolio_profiles_name_format
    check (name is null
           or (char_length(name) between 1 and 100 and name !~ '[[:cntrl:]]'));

-- Permissions (on top of the Row Level Security policies from schema.sql)
alter table public.portfolio_profiles enable row level security;

revoke all on public.portfolio_profiles from anon;
revoke all on public.portfolio_profiles from authenticated;
grant select on public.portfolio_profiles to authenticated;
grant update (name, username, avatar_url) on public.portfolio_profiles to authenticated;

commit;
