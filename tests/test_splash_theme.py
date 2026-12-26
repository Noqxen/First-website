"""End-to-end browser checks. Run through tests/run.sh (it starts a local server first)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FIXTURES = os.path.join(HERE, "fixtures")
OUT = os.environ.get("OUT_DIR", os.path.join(HERE, "output"))
os.makedirs(OUT, exist_ok=True)
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE_URL", "http://127.0.0.1:8765/")
res=[]
def check(n,ok,d=""): res.append(ok); print(("PASS " if ok else "FAIL ")+n+((" -> "+str(d)) if d and not ok else ""))
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w,h,reduce=False):
        ctx=b.new_context(viewport={"width":w,"height":h}, reduced_motion="reduce" if reduce else "no-preference"); pg=ctx.new_page()
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        pg.errs=[]; pg.on("pageerror", lambda e: pg.errs.append(str(e)))
        pg.add_init_script("document.addEventListener('securitypolicyviolation', e => { (window.__v = window.__v || []).push(e.violatedDirective + ' ' + e.blockedURI); });")
        return pg
    # phone -> phone video, visible straight away
    pg=page(390,844); pg.goto(BASE+"index.html", wait_until="commit"); pg.wait_for_selector("#splashVideo", state="attached")
    pg.wait_for_timeout(150)
    check("phone: overlay covers the page at start", pg.evaluate("getComputedStyle(document.getElementById('splash')).display")=="flex")
    check("phone: portrait video chosen", "media/splash-phone.mp4" in pg.evaluate("document.getElementById('splashVideo').src"), pg.evaluate("document.getElementById('splashVideo').src"))
    check("phone: page scroll locked while it plays", pg.evaluate("getComputedStyle(document.body).overflow")=="hidden")
    pg.click("#splashSkip"); pg.wait_for_timeout(900)
    check("phone: Skip removes the overlay and unlocks scrolling", pg.evaluate("document.getElementById('splash').hidden") and pg.evaluate("getComputedStyle(document.body).overflowY")!="hidden")
    pg.goto(BASE+"index.html"); pg.wait_for_timeout(400)
    check("second visit in same session: no loading screen", pg.evaluate("getComputedStyle(document.getElementById('splash')).display")=="none")
    # desktop -> wide video
    pg=page(1280,800); pg.goto(BASE+"index.html", wait_until="commit"); pg.wait_for_selector("#splashVideo", state="attached"); pg.wait_for_timeout(200)
    check("desktop: wide video chosen", "media/splash-desktop.mp4" in pg.evaluate("document.getElementById('splashVideo').src"))
    # always finishes by itself within MAX (video may be unsupported in this test browser, which is also a fallback)
    pg.wait_for_timeout(5600)
    check("desktop: loading screen ends on its own", pg.evaluate("document.getElementById('splash').hidden"))
    check("no CSP violations / JS errors", pg.evaluate("window.__v||[]")==[] and pg.errs==[], (pg.evaluate("window.__v||[]"), pg.errs))
    # media files reachable
    for f in ["splash-phone.mp4","splash-desktop.mp4","splash-phone-poster.jpg","splash-desktop-poster.jpg"]:
        r=pg.request.get(BASE+"assets/media/"+f); check("serves media/"+f, r.ok and len(r.body())>10000)
    # reduced motion -> skipped
    pg=page(1280,800,reduce=True); pg.goto(BASE+"index.html"); pg.wait_for_timeout(400)
    check("reduced motion: loading screen skipped", pg.evaluate("getComputedStyle(document.getElementById('splash')).display")=="none")
    # theme toggle
    pg=page(1280,800); pg.add_init_script("sessionStorage.setItem('splashSeen','1')"); pg.goto(BASE+"index.html"); pg.wait_for_timeout(400)
    before=pg.evaluate("getComputedStyle(document.body).backgroundColor"); pg.click("#themeToggle"); pg.wait_for_timeout(200)
    after=pg.evaluate("getComputedStyle(document.body).backgroundColor")
    check("theme toggle changes the colours and is remembered", before!=after and pg.evaluate("localStorage.getItem('theme')")=="dark")
    pg.reload(); pg.wait_for_timeout(300)
    check("saved theme applies after reload", pg.evaluate("document.documentElement.dataset.theme")=="dark")
    # mobile menu
    pg=page(390,844); pg.add_init_script("sessionStorage.setItem('splashSeen','1')"); pg.goto(BASE+"index.html"); pg.wait_for_timeout(300)
    check("mobile: menu closed at first", not pg.is_visible("#mobileNav"))
    pg.click("#menuToggle"); check("mobile: menu opens", pg.is_visible("#mobileNav"))
    pg.click("#mobileNav a[href='#skills']"); pg.wait_for_timeout(400); check("mobile: menu closes after choosing a link", not pg.is_visible("#mobileNav"))
    b.close()
print(f"{sum(res)}/{len(res)} passed")
sys.exit(0 if all(res) else 1)
