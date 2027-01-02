Checkout-------------> pukar-poudel.com.np

## Repository layout

The root holds the deployed site files (`index.html`, `style.css`, `script.js`, other pages) so the live domain keeps serving them without any hosting changes.

| Path | Purpose |
|---|---|
| `spotify/` | Floating Spotify player (`spotify.css`, `spotify.js`) loaded by `index.html` |
| `projects/` | Sub-projects, e.g. the Bikram Sambat calendar |
| `fonts/`, `icons/` | Local fonts and app icons |
| `supabase/` | Visit-counter SQL setup |
| `.well-known/` | Domain security file |
| `_headers` | Security headers applied by the host |

## Performance & security

- `_headers`: CSP, HSTS, referrer/permission policies, and `Cache-Control` (immutable fonts, revalidated HTML/CSS/JS).
- Self-hosted fonts preloaded, non-critical scripts `defer`red, Spotify iframe loaded on demand, service worker precache.
- `robots.txt` blocks aggressive scraper/AI bots; contact form uses a honeypot and minimum fill time.
- Cookies use `Secure` on HTTPS and `SameSite=Strict` for the random `visitor_id`.
- Network circuit breakers in `visits.js` and `spotify/spotify.js` stop repeated failing requests.

## Visit counter

After a visitor accepts the cookie banner, `visits.js` stores a random ID cookie and logs the page view to the
`portfolio_visits` table in Supabase (setup and example queries in `supabase/visits.sql`). Declining logs nothing.
See `privacy.html` for what is collected.
