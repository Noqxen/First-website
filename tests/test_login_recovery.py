"""End-to-end browser checks. Run through tests/run.sh (it starts a local server first)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FIXTURES = os.path.join(HERE, "fixtures")
OUT = os.environ.get("OUT_DIR", os.path.join(HERE, "output"))
os.makedirs(OUT, exist_ok=True)
import json, base64, time
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE_URL", "http://127.0.0.1:8765/"); SB="rejarsuilmgalwtjnuto.supabase.co"
res=[]
def check(n,ok,d=""):
    res.append(ok); print(("PASS " if ok else "FAIL ")+n+((" -> "+str(d)) if d and not ok else ""))
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).rstrip(b"=").decode()
def jwt(): return b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":"u1","aud":"authenticated","role":"authenticated","exp":int(time.time())+3600,"email":"pukar@example.com","session_id":"s1"})+".sig"
USER={"id":"u1","aud":"authenticated","role":"authenticated","email":"pukar@example.com","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
CORS={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(viewport=None, handler=None):
        ctx=b.new_context(viewport=viewport or {"width":1280,"height":800}); pg=ctx.new_page()
        pg.calls=[]; pg.errors=[]; pg.dialogs=[]
        pg.add_init_script("document.addEventListener('securitypolicyviolation', e => { (window.__v = window.__v || []).push(e.violatedDirective + ' ' + e.blockedURI); });")
        pg.on("pageerror", lambda e: pg.errors.append(str(e))); pg.on("dialog", lambda d:(pg.dialogs.append(d.message), d.accept()))
        def h(route):
            req=route.request; u=req.url
            if u.startswith(BASE): return route.continue_()
            if SB in u:
                pg.calls.append((req.method, u.split(SB)[1], req.post_data))
                if req.method=="OPTIONS": return route.fulfill(status=204, headers=CORS)
                if "/auth/v1/recover" in u: return route.fulfill(status=200, content_type="application/json", headers=CORS, body="{}")
                if "/auth/v1/resend" in u: return route.fulfill(status=200, content_type="application/json", headers=CORS, body="{}")
                if "/auth/v1/user" in u: return route.fulfill(status=200, content_type="application/json", headers=CORS, body=json.dumps(USER))
                return route.fulfill(status=404, content_type="application/json", headers=CORS, body='{"message":"nf"}')
            route.abort()
        ctx.route("**/*", h); return pg
    toasts=lambda pg: pg.evaluate("[...document.querySelectorAll('.toast-text')].map(e=>e.textContent)")

    # icons
    for f in ["index.html","login.html","signup.html","profile.html","forgot.html","reset.html"]:
        pg=page(); pg.goto(BASE+f); pg.wait_for_timeout(500)
        hrefs=pg.evaluate("[...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map(l=>l.getAttribute('href'))")
        ok=[pg.request.get(BASE+h).ok for h in hrefs]
        check(f+": new tab icon linked and reachable", "assets/icons/icon-32.png" in hrefs and all(ok) and not any("tab_icon" in h for h in hrefs), (hrefs, ok))
        check(f+": no CSP violations / JS errors", pg.evaluate("window.__v||[]")==[] and pg.errors==[], (pg.evaluate("window.__v||[]"), pg.errors))

    # login: show/hide + caps lock + links
    pg=page(); pg.goto(BASE+"login.html"); pg.wait_for_timeout(500)
    pg.fill("#loginPassword","secret123")
    check("login: password hidden by default", pg.get_attribute("#loginPassword","type")=="password")
    pg.click(".reveal-btn")
    check("login: Show reveals the password", pg.get_attribute("#loginPassword","type")=="text" and pg.inner_text(".reveal-btn")=="Hide")
    pg.click(".reveal-btn")
    check("login: Hide hides it again", pg.get_attribute("#loginPassword","type")=="password")
    pg.evaluate("document.getElementById('loginPassword').dispatchEvent(Object.assign(new KeyboardEvent('keydown',{key:'A'}),{getModifierState:()=>true}))")
    check("login: caps lock warning appears", pg.is_visible(".caps-warning") or pg.evaluate("!document.querySelector('.caps-warning').hidden"))
    check("login: forgot-password link present", pg.get_attribute(".forgot-link","href")=="forgot.html")
    check("login: resend button hidden at first", not pg.is_visible("#resendBtn"))
    pg.screenshot(path=OUT + "/lg-login.png")

    # unverified email -> resend
    pg.evaluate("supabaseClient.auth.signInWithPassword = async () => ({data:null, error:{message:'Email not confirmed', name:'AuthApiError', status:400}}); 0")
    pg.fill("#loginEmail","pukar@example.com"); pg.click("#loginForm button[type=submit]"); pg.wait_for_timeout(400)
    check("login: unverified -> resend button shown", pg.is_visible("#resendBtn"))
    pg.click("#resendBtn"); pg.wait_for_timeout(500)
    check("login: resend calls the server and confirms", any("/auth/v1/resend" in c[1] for c in pg.calls) and any("Verification email sent" in t for t in toasts(pg)), (pg.calls, toasts(pg)))
    check("login: button label restored after request", pg.inner_text("#loginForm button[type=submit]")=="Login")

    # busy label
    pg=page(); pg.goto(BASE+"login.html"); pg.wait_for_timeout(400)
    pg.evaluate("supabaseClient.auth.signInWithPassword = () => new Promise(()=>{}); 0")
    pg.fill("#loginEmail","pukar@example.com"); pg.fill("#loginPassword","abcdefghij1"); pg.click("#loginForm button[type=submit]"); pg.wait_for_timeout(300)
    check("login: shows 'Logging in…' and disables the button", pg.inner_text("#loginForm button[type=submit]")=="Logging in…" and pg.is_disabled("#loginForm button[type=submit]"))

    # already logged in -> redirected
    ctx=b.new_context(); pg=ctx.new_page()
    # (session stored the way supabase-js stores it)
    pg=page(); pg.goto(BASE+"login.html"); pg.wait_for_timeout(300)
    key="sb-rejarsuilmgalwtjnuto-auth-token"
    pg.evaluate("([k,t,u])=>localStorage.setItem(k, JSON.stringify({access_token:t,refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:u}))",[key,jwt(),USER])
    pg.goto(BASE+"login.html"); pg.wait_for_timeout(1200)
    check("login: already logged in -> sent to the home page", pg.url.endswith("index.html"), pg.url)

    # forgot password
    pg=page(); pg.goto(BASE+"forgot.html"); pg.wait_for_timeout(400)
    pg.click("#forgotForm button[type=submit]")
    check("forgot: invalid email -> in-page message", toasts(pg)[-1:]==["Please enter a valid email address."], toasts(pg))
    pg.fill("#forgotEmail","pukar@example.com"); pg.click("#forgotForm button[type=submit]"); pg.wait_for_timeout(700)
    rec=[c for c in pg.calls if "/auth/v1/recover" in c[1] and c[0]=="POST"]
    check("forgot: sends the reset request with reset.html as the destination", len(rec)==1 and "reset.html" in (rec[0][1]+str(rec[0][2])), pg.calls)
    check("forgot: neutral success message", any("If an account exists" in t for t in toasts(pg)), toasts(pg))
    check("forgot: button locked for a minute", pg.is_disabled("#forgotForm button[type=submit]") and pg.inner_text("#forgotForm button[type=submit]")=="Link sent")
    check("forgot: no native popups", pg.dialogs==[])

    # reset: opened without a link
    pg=page(); pg.goto(BASE+"reset.html"); pg.wait_for_timeout(600)
    check("reset: no link -> 'invalid or expired' + form hidden", pg.is_visible("#resetExpired") and not pg.is_visible("#resetForm"))
    pg=page(); pg.goto(BASE+"reset.html#error=access_denied&error_code=otp_expired"); pg.wait_for_timeout(600)
    check("reset: expired link -> message", pg.is_visible("#resetExpired") and not pg.is_visible("#resetForm"))

    # reset: valid recovery link
    pg=page(); pg.goto(BASE+"reset.html#access_token="+jwt()+"&refresh_token=r1&expires_in=3600&token_type=bearer&type=recovery"); pg.wait_for_timeout(1800)
    check("reset: valid link -> form shown", pg.is_visible("#resetForm") and not pg.is_visible("#resetExpired"), pg.inner_text(".auth-box"))
    check("reset: 5 requirements listed, none ticked", pg.locator("#passwordRules li").count()==5 and pg.locator("#passwordRules li.met").count()==0)
    pg.fill("#newPassword","short")
    check("reset: weak password not green", "is-valid" not in (pg.get_attribute("#newPassword","class") or ""))
    pg.fill("#newPassword","pukar12345")
    pg.wait_for_timeout(300)
    check("reset: password containing the email name is caught", "is-valid" not in (pg.get_attribute("#newPassword","class") or ""))
    pg.fill("#newPassword","good.Pass_phrase42"); pg.fill("#newPasswordConfirm","good.Pass_phrase4")
    check("reset: mismatch shown", "do not match" in pg.inner_text("#confirmHint"))
    pg.fill("#newPasswordConfirm","good.Pass_phrase42"); pg.wait_for_timeout(300)
    check("reset: all ticks + both fields green", pg.locator("#passwordRules li.met").count()==5 and "is-valid" in pg.get_attribute("#newPassword","class") and "is-valid" in pg.get_attribute("#newPasswordConfirm","class"))
    pg.screenshot(path=OUT + "/lg-reset.png")
    pg.click("#resetForm button[type=submit]"); pg.wait_for_timeout(1500)
    put=[c for c in pg.calls if c[0]=="PUT" and "/auth/v1/user" in c[1]]
    check("reset: saves the new password and goes home", len(put)==1 and "good.Pass_phrase42" in (put[0][2] or "") and pg.url.endswith("index.html"), (pg.calls, pg.url))

    # mobile
    pg=page({"width":390,"height":844}); pg.goto(BASE+"login.html"); pg.wait_for_timeout(500)
    pg.fill("#loginEmail","pukar@example.com"); pg.fill("#loginPassword","x")
    check("mobile: login does not scroll sideways", pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth"))
    pg.screenshot(path=OUT + "/lg-mobile.png")
    b.close()
print(f"{sum(res)}/{len(res)} passed")
sys.exit(0 if all(res) else 1)
