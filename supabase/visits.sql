-- Visit log for the portfolio. Run once in the Supabase SQL editor.
-- The public (publishable) key can only INSERT rows; reading needs the dashboard or service role.

create table if not exists public.portfolio_visits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor_id uuid not null,
  page text not null check (char_length(page) between 1 and 200),
  referrer text check (char_length(referrer) <= 300),
  language text check (char_length(language) <= 20),
  timezone text check (char_length(timezone) <= 60),
  screen text check (char_length(screen) <= 20),
  user_agent text check (char_length(user_agent) <= 300),
  ip text,
  device text check (device in ('phone','tablet','desktop')),
  browser text check (char_length(browser) <= 40),
  os text check (char_length(os) <= 40),
  visitor_name text check (char_length(visitor_name) <= 60)
);

-- The database fills in the IP from the request headers, so visitors cannot fake it.
alter table public.portfolio_visits alter column ip set default
  nullif(trim(split_part(coalesce(
    current_setting('request.headers', true)::json->>'cf-connecting-ip',
    current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1)), '');

create index if not exists portfolio_visits_created_at_idx on public.portfolio_visits (created_at desc);
create index if not exists portfolio_visits_visitor_id_idx on public.portfolio_visits (visitor_id);

alter table public.portfolio_visits enable row level security;
revoke all on public.portfolio_visits from anon, authenticated;
revoke insert (visitor_name) on public.portfolio_visits from anon;
grant insert (visitor_id, page, referrer, language, timezone, screen, user_agent, device, browser, os)
  on public.portfolio_visits to anon;

create policy "website can log a visit" on public.portfolio_visits
  for insert to anon with check (true);

create or replace view public.portfolio_visit_summary with (security_invoker = true) as
select (created_at at time zone 'Asia/Kathmandu')::date as day,
       count(*) as page_views,
       count(distinct visitor_id) as unique_visitors
from public.portfolio_visits
group by 1
order by 1 desc;

revoke all on public.portfolio_visit_summary from anon, authenticated;

-- Example queries (run in the SQL editor):
-- select * from portfolio_visit_summary;
-- select page, count(*) from portfolio_visits group by page order by 2 desc;
-- select coalesce(nullif(referrer, ''), 'direct') as source, count(*) from portfolio_visits group by 1 order by 2 desc;
-- select created_at, ip, device, browser, os, page from portfolio_visits order by created_at desc limit 50;
-- select device, count(distinct visitor_id) from portfolio_visits group by 1;
-- Delete one visitor's data on request:
-- delete from portfolio_visits where visitor_id = '<their id>';
