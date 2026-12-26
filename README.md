# Pukar Poudel - portfolio

Source of [pukar-poudel.com.np](https://pukar-poudel.com.np): a static site (HTML, CSS, vanilla
JavaScript) with a contact form and a Supabase login.

| File | Purpose |
| --- | --- |
| `index.html` | Home page |
| `login.html`, `signup.html`, `forgot.html`, `reset.html`, `profile.html` | Account pages |
| `style.css`, `auth.css` | Styles (home page, account pages) |
| `auth.js`, `signup.js`, `recovery.js`, `profile.js`, `password-toggle.js` | Account page scripts |
| `supabase-config.js` | Supabase client and helpers |
| `ui.js` | On-page notifications |
| `script.js` | Home page behaviour |
| `vendor/` | Third-party library hosted here (see its README) |
| `supabase/` | Database setup: run `schema.sql`, then `security.sql` |
| `_headers` | Security headers (Netlify) |

The site has a strict Content-Security-Policy: no inline scripts or styles and no external hosts.
Keep code in the `.js` and `.css` files, and change the policy in the HTML pages and `_headers` together.

Supabase: add `https://pukar-poudel.com.np/reset.html` to Authentication > URL Configuration > Redirect URLs.
Report security problems as described in [SECURITY.md](SECURITY.md).
