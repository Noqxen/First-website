"""End-to-end browser checks. Run through tests/run.sh (it starts a local server first)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FIXTURES = os.path.join(HERE, "fixtures")
OUT = os.environ.get("OUT_DIR", os.path.join(HERE, "output"))
os.makedirs(OUT, exist_ok=True)
import json, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:8765/")
SCR = OUT + "/"
results = []
def check(name, ok, detail=""):
    results.append((name, ok))
    print(("PASS " if ok else "FAIL ") + name + ((" -> " + str(detail)) if detail and not ok else ""))

STUB_USER = "supabaseClient.auth.getUser = async () => ({data:{user:{id:'u1',email:'pukar@example.com',user_metadata:{name:'Pukar Poudel',username:'pukar'}}}});"

with sync_playwright() as p:
    b = p.chromium.launch()

    def new_page(viewport=None, stub_user=False):
        ctx = b.new_context(viewport=viewport or {"width": 1280, "height": 800})
        pg = ctx.new_page()
        pg.errors = []; pg.external = []; pg.dialogs = []
        pg.add_init_script("document.addEventListener('securitypolicyviolation', e => { (window.__v = window.__v || []).push(e.violatedDirective + ' ' + e.blockedURI); });")
        pg.on("pageerror", lambda e: pg.errors.append(str(e)))
        pg.on("dialog", lambda d: (pg.dialogs.append(d.message), d.accept()))
        def handle(route):
            url = route.request.url
            if url.startswith(BASE):
                if stub_user and url.endswith("supabase-config.js"):
                    route.fulfill(status=200, content_type="application/javascript", body=route.fetch().text() + "\n" + STUB_USER)
                else:
                    route.continue_()
            elif 'rejarsuilmgalwtjnuto.supabase.co' in url:
                cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
                if route.request.method == "OPTIONS": route.fulfill(status=204, headers=cors)
                else: route.fulfill(status=404, content_type="application/json", headers=cors, body='{"message":"not found"}')
            else:
                pg.external.append(url); route.abort()
        ctx.route("**/*", handle)
        return pg

    violations = lambda pg: pg.evaluate("window.__v || []")
    toasts = lambda pg: pg.evaluate("[...document.querySelectorAll('.toast-text')].map(e => e.textContent)")
    last_toast = lambda pg: (toasts(pg) or [None])[-1]
    cls = lambda pg, sel: (pg.get_attribute(sel, "class") or "")
    met_count = lambda pg: pg.locator("#passwordRules li.met").count()

    # ================= every page loads cleanly =================
    for page in ["index.html", "login.html", "signup.html"]:
        pg = new_page(); pg.goto(BASE + page); pg.wait_for_timeout(1200)
        check(f"{page}: no CSP violations, JS errors or third-party requests",
              violations(pg) == [] and pg.errors == [] and pg.external == [], (violations(pg), pg.errors, pg.external))

    # ================= notifications =================
    pg = new_page(); pg.goto(BASE + "login.html"); pg.wait_for_timeout(500)
    pg.evaluate("showToast('<img src=x onerror=alert(1)>', 'error'); 0")
    check("toast shows text literally (no HTML injected)",
          pg.locator(".toast img").count() == 0 and last_toast(pg) == "<img src=x onerror=alert(1)>")
    pg.click(".toast-close"); pg.wait_for_timeout(500)
    check("toast close button removes it", pg.locator(".toast").count() == 0)
    pg.mouse.move(5, 5); pg.evaluate("showToast('short lived', 'info', 300); 0"); pg.wait_for_timeout(1000)
    check("toast dismisses itself", pg.locator(".toast").count() == 0)
    pg.evaluate("for (let i = 0; i < 7; i++) showToast('msg ' + i, 'info', 60000)")
    check("at most 4 toasts stay on screen", pg.locator(".toast").count() == 4)

    # ================= login =================
    pg = new_page(); pg.goto(BASE + "login.html"); pg.wait_for_timeout(500)
    pg.click("#loginForm button[type=submit]")
    check("login: empty form -> in-page message", last_toast(pg) == "Please enter a valid email address.", toasts(pg))
    pg.fill("#loginEmail", "a@b.com"); pg.click("#loginForm button[type=submit]")
    check("login: missing password -> in-page message", last_toast(pg) == "Please enter your password.", toasts(pg))

    pg.evaluate("supabaseClient.auth.signInWithPassword = async () => ({data:null, error:{message:'Failed to fetch', name:'AuthRetryableFetchError', status:0}})")
    pg.fill("#loginPassword", "whatever12345")
    for _ in range(6):
        pg.click("#loginForm button[type=submit]"); pg.wait_for_timeout(200)
    check("login: network problem has its own message", last_toast(pg) == "Can't reach the server. Check your internet connection and try again.", last_toast(pg))
    check("login: network problems never lock the form", "Too many failed" not in " ".join(toasts(pg)), toasts(pg))

    pg.evaluate("supabaseClient.auth.signInWithPassword = async () => ({data:null, error:{message:'Invalid login credentials', status:400}})")
    for _ in range(5):
        pg.click("#loginForm button[type=submit]"); pg.wait_for_timeout(200)
    check("login: wrong password -> clear message", "Incorrect email or password." in toasts(pg), toasts(pg))
    pg.click("#loginForm button[type=submit]"); pg.wait_for_timeout(200)
    check("login: locked after 5 wrong passwords", "Too many failed attempts" in last_toast(pg), last_toast(pg))
    pg.screenshot(path=SCR + "ux-login-toast.png")
    check("login: no native popups used", pg.dialogs == [], pg.dialogs)

    pg = new_page(); pg.goto(BASE + "login.html"); pg.wait_for_timeout(500)
    pg.evaluate("supabaseClient.auth.signInWithPassword = async () => ({data:{}, error:null})")
    pg.fill("#loginEmail", "a@b.com"); pg.fill("#loginPassword", "rightpass12345")
    pg.click("#loginForm button[type=submit]"); pg.wait_for_url("**/index.html"); pg.wait_for_timeout(500)
    check("login: success shows 'Welcome back!' on the next page", last_toast(pg) == "Welcome back!", toasts(pg))
    check("login: success used no native popup", pg.dialogs == [])

    # ================= signup: live checks =================
    pg = new_page(); pg.goto(BASE + "signup.html"); pg.wait_for_timeout(500)
    check("signup: starts neutral (nothing green, nothing ticked)",
          pg.locator(".is-valid").count() == 0 and pg.locator(".is-invalid").count() == 0 and met_count(pg) == 0)
    check("signup: 5 password requirements listed", pg.locator("#passwordRules li").count() == 5)

    pg.fill("#signupName", "P")
    check("name: one letter is not enough", "is-valid" not in cls(pg, "#signupName"))
    pg.fill("#signupName", "Pukar Poudel")
    check("name: glows green when complete", "is-valid" in cls(pg, "#signupName"))
    pg.wait_for_timeout(500)
    glow = pg.evaluate("getComputedStyle(document.getElementById('signupName')).boxShadow")
    check("name: the glow is really green", "0, 108, 78" in glow, glow)

    pg.evaluate("window.__avail = true; supabaseClient.rpc = async () => ({data: window.__avail, error: null})")
    pg.fill("#signupUsername", "ab")
    check("username: too short -> format hint, not green",
          "is-valid" not in cls(pg, "#signupUsername") and "3 to 30" in pg.inner_text("#usernameHint"))
    pg.fill("#signupUsername", "pukar_p"); pg.wait_for_timeout(900)
    check("username: available -> green + hint", "is-valid" in cls(pg, "#signupUsername") and "available" in pg.inner_text("#usernameHint"), pg.inner_text("#usernameHint"))
    pg.evaluate("window.__avail = false")
    pg.fill("#signupUsername", "takenname"); pg.wait_for_timeout(900)
    check("username: taken -> red + hint", "is-invalid" in cls(pg, "#signupUsername") and "already taken" in pg.inner_text("#usernameHint"), pg.inner_text("#usernameHint"))
    pg.evaluate("window.__avail = true")
    pg.fill("#signupUsername", "pukar_p"); pg.wait_for_timeout(900)

    pg.fill("#signupEmail", "abc")
    check("email: invalid is not green", "is-valid" not in cls(pg, "#signupEmail"))
    pg.locator("#signupEmail").blur()
    check("email: turns red after leaving it wrong", "is-invalid" in cls(pg, "#signupEmail"))
    pg.fill("#signupEmail", "pukarpoudel@example.com")
    check("email: glows green when valid", "is-valid" in cls(pg, "#signupEmail") and "is-invalid" not in cls(pg, "#signupEmail"))

    pg.fill("#signupPassword", "abc")
    check("password: 'abc' ticks only the letter rule", met_count(pg) == 1 and "met" in (pg.locator("#passwordRules li").nth(1).get_attribute("class") or ""))
    pg.fill("#signupPassword", "abcdefghij")
    check("password: 10 letters -> 4 of 5 ticked, not green", met_count(pg) == 4 and "is-valid" not in cls(pg, "#signupPassword"))
    pg.fill("#signupPassword", "pukarpoudel1")
    check("password: containing the email name is caught", met_count(pg) == 4 and "is-valid" not in cls(pg, "#signupPassword"))
    pg.fill("#signupPassword", "password123")
    check("password: common password is caught", pg.locator("#passwordRules li").nth(3).get_attribute("class") in (None, ""))
    pg.fill("#signupPassword", "good.Pass_phrase42")
    check("password: all 5 ticked and glows green", met_count(pg) == 5 and "is-valid" in cls(pg, "#signupPassword"))
    tick = pg.evaluate("getComputedStyle(document.querySelector('#passwordRules li.met .rule-icon'), '::after').content")
    check("password: the green tick symbol is shown", "✓" in tick, tick)
    pg.wait_for_timeout(500)
    tickcolor = pg.evaluate("getComputedStyle(document.querySelector('#passwordRules li.met')).color")
    check("password: ticked line is green", "0, 108, 78" in tickcolor, tickcolor)
    check("password: screen readers get '(done)'", "(done)" in pg.inner_text("#passwordRules li.met .sr-only") or pg.evaluate("document.querySelector('#passwordRules li.met .sr-only').textContent").strip() == "(done)")

    pg.fill("#confirmPassword", "different.Pass42")
    check("confirm: mismatch -> not green + hint", "is-valid" not in cls(pg, "#confirmPassword") and "do not match" in pg.inner_text("#confirmHint"))
    pg.fill("#confirmPassword", "good.Pass_phrase42")
    check("confirm: match -> green + hint", "is-valid" in cls(pg, "#confirmPassword") and "match" in pg.inner_text("#confirmHint") and "✓" in pg.inner_text("#confirmHint"))
    check("signup: every field is green when all correct", pg.locator("#signupForm input.is-valid").count() == 5)
    pg.screenshot(path=SCR + "ux-signup.png")
    check("signup: no CSP violations (green check image allowed)", violations(pg) == [], violations(pg))

    # submit with everything valid -> redirects to login with a flash message
    pg.evaluate("supabaseClient.auth.signUp = async (a) => { sessionStorage.setItem('signUpArgs', JSON.stringify(a)); return {data:{}, error:null}; }")
    pg.click("#signupForm button[type=submit]"); pg.wait_for_url("**/login.html"); pg.wait_for_timeout(500)
    args = json.loads(pg.evaluate("sessionStorage.getItem('signUpArgs')") or "null")
    check("signup: sent the cleaned details", args and args["options"]["data"] == {"name": "Pukar Poudel", "username": "pukar_p"}, args)
    check("signup: success message shows on the login page", (last_toast(pg) or "").startswith("Account created!"), toasts(pg))
    check("signup: no native popups used", pg.dialogs == [], pg.dialogs)

    # empty submit -> messages, not browser bubbles
    pg = new_page(); pg.goto(BASE + "signup.html"); pg.wait_for_timeout(500)
    pg.click("#signupForm button[type=submit]")
    check("signup: empty submit -> in-page message + focus on the name",
          last_toast(pg) == "Please enter your full name." and pg.evaluate("document.activeElement.id") == "signupName", (toasts(pg), pg.evaluate("document.activeElement.id")))
    pg.fill("#signupName", "Test User"); pg.fill("#signupUsername", "tester"); pg.fill("#signupEmail", "t@example.com")
    pg.fill("#signupPassword", "short1"); pg.fill("#confirmPassword", "short1"); pg.click("#signupForm button[type=submit]")
    check("signup: weak password -> in-page message", last_toast(pg) == "Password must be at least 10 characters.", last_toast(pg))
    check("signup: bad submit marks the weak field", "is-invalid" in cls(pg, "#signupPassword"))

    # phone-sized screen
    pm = new_page({"width": 390, "height": 844}); pm.goto(BASE + "signup.html"); pm.wait_for_timeout(500)
    pm.fill("#signupName", "Pukar Poudel"); pm.fill("#signupPassword", "good.Pass_phrase42")
    pm.evaluate("showToast('Account created! Check your email to verify it, then log in.', 'success', 60000); 0")
    pm.screenshot(path=SCR + "ux-signup-mobile.png", full_page=True)
    check("mobile: page does not scroll sideways", pm.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))

    # ================= profile =================
    pg = new_page(stub_user=True)
    pg.goto(BASE + "profile.html"); pg.wait_for_function("document.getElementById('profileName').value !== ''", timeout=15000)
    check("profile: loads without errors", violations(pg) == [] and pg.errors == [], (violations(pg), pg.errors))
    pg.set_input_files("#profilePicInput", os.path.join(FIXTURES, "evil.svg")); pg.wait_for_timeout(300)
    check("profile: SVG upload -> in-page message", "JPEG, PNG, WebP or GIF" in (last_toast(pg) or ""), toasts(pg))
    pg.fill("#profileUsername", "ab"); pg.click("#profileForm button[type=submit]")
    check("profile: short username -> in-page message", "3 to 30" in (last_toast(pg) or ""), toasts(pg))
    check("profile: no native popups used", pg.dialogs == [], pg.dialogs)

    # logged-in header still works
    pg = new_page(stub_user=True); pg.goto(BASE + "index.html"); pg.wait_for_timeout(1500)
    pg.click(".profile-pic")
    check("header: menu opens", "show" in cls(pg, ".profile-menu"))
    pg.evaluate("supabaseClient.auth.signOut = async () => ({error:null})")
    pg.click(".profile-menu a:has-text('Logout')"); pg.wait_for_url("**/login.html"); pg.wait_for_timeout(400)
    check("logout: shows a message on the login page", last_toast(pg) == "You have been logged out.", toasts(pg))
    b.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results)-len(failed)}/{len(results)} checks passed")
sys.exit(1 if failed else 0)
