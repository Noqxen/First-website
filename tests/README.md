# Browser tests

Headless Chromium checks that run against a local copy of the site. All calls to Supabase are
faked, so nothing touches the real project and no account is needed.

```
pip install -r tests/requirements.txt
playwright install chromium
npm test            # or: bash tests/run.sh
```

| File | What it checks |
| --- | --- |
| `test_ux.py` | Toast notifications, signup glow and password checklist, profile page, no CSP violations |
| `test_login_recovery.py` | Tab icon, show/hide password, resend email, forgot/reset password flow |
| `test_remember_me.py` | "Keep me logged in" keeps or ends the login when the browser is reopened |
| `test_splash_theme.py` | Loading-screen videos (phone/desktop), light/dark switch, mobile menu |

Screenshots are written to `tests/output/` (not committed). The headless Chromium used here cannot
play H.264 video, so the loading-screen tests check that the right file is chosen and that the
screen always ends, not the playback itself.
