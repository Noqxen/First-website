-- Run this in the Supabase SQL editor (project pazutpfupsfoekknvjgb) AFTER supabase/schema.sql.
-- It is safe to run more than once.
--
-- What it does:
--   * Cleans up old profile values that the new rules would reject
--       (an avatar that is not a small base64 image is cleared; names are trimmed to 100 characters)
--   * Adds database rules: name length, no control characters, avatar must be a small base64 image
--   * Locks down permissions: signed-out visitors get no access to profiles, and signed-in users
--     can read their own row and change only name, username and avatar_url
--   * Pins the search_path of the cooldown trigger function

begin;

-- The cooldown trigger would block these clean-up edits, so pause it for a moment.
alter table public.profiles disable trigger profiles_enforce_limits;

update public.profiles
   set avatar_url = null
 where avatar_url is not null
   and (char_length(avatar_url) > 1000000
        or avatar_url !~ '^data:image/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$');

update public.profiles
   set name = nullif(btrim(left(regexp_replace(name, '[[:cntrl:]]', '', 'g'), 100)), '')
 where name is not null
   and (char_length(name) > 100 or name ~ '[[:cntrl:]]' or name = '' or name <> btrim(name));

alter table public.profiles enable trigger profiles_enforce_limits;

-- Data rules
alter table public.profiles drop constraint if exists profiles_avatar_format;
alter table public.profiles add constraint profiles_avatar_format
    check (avatar_url is null
           or (char_length(avatar_url) <= 1000000
               and avatar_url ~ '^data:image/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$'));

alter table public.profiles drop constraint if exists profiles_name_format;
alter table public.profiles add constraint profiles_name_format
    check (name is null
           or (char_length(name) between 1 and 100 and name !~ '[[:cntrl:]]'));

-- Permissions (on top of the Row Level Security policies from schema.sql)
alter table public.profiles enable row level security;

revoke all on public.profiles from anon;
revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (name, username, avatar_url) on public.profiles to authenticated;

-- Trigger function hygiene
alter function public.enforce_profile_limits() set search_path = public;

commit;
