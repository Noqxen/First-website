# Vendored libraries

These files are served from this site instead of a third-party CDN, so the page can use a strict
Content-Security-Policy (`script-src 'self'`) and nobody else can change the code that runs on it.

| File | Package | Version | SHA-256 |
| --- | --- | --- | --- |
| `supabase-js.js` | `@supabase/supabase-js` (`dist/umd/supabase.js`) | 2.119.2 | `8816af04d9915dbba1882d6f84f0b402dc40268063a63d9c66d24f52f371c263` |

The fonts in `../../assets/fonts/` (Outfit, Hanken Grotesk, JetBrains Mono) come from the `@fontsource/*` packages (SIL Open Font License, see `../../assets/fonts/LICENSE-OFL.txt`).

## Updating supabase-js

```
npm pack @supabase/supabase-js@<new version>
tar -xzf supabase-supabase-js-<new version>.tgz
cp package/dist/umd/supabase.js js/vendor/supabase-js.js
sha256sum js/vendor/supabase-js.js     # update the table above
```

Then test sign up, login and the profile page before deploying. Check the Supabase release notes
for security fixes every few months.
