"""End-to-end browser checks. Run through tests/run.sh (it starts a local server first)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FIXTURES = os.path.join(HERE, "fixtures")
OUT = os.environ.get("OUT_DIR", os.path.join(HERE, "output"))
os.makedirs(OUT, exist_ok=True)
import json, base64, time
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE_URL", "http://127.0.0.1:8765/"); SB="rejarsuilmgalwtjnuto.supabase.co"
CORS={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).rstrip(b"=").decode()
def jwt(): return b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":"u1","aud":"authenticated","role":"authenticated","exp":int(time.time())+3600,"email":"pukar@example.com","session_id":"s1"})+".sig"
USER={"id":"u1","aud":"authenticated","role":"authenticated","email":"pukar@example.com","app_metadata":{},"user_metadata":{"name":"Pukar"},"created_at":"2026-01-01T00:00:00Z"}
res=[]
def check(n,ok,d=""): res.append(ok); print(("PASS " if ok else "FAIL ")+n+((" -> "+str(d)) if d and not ok else ""))
def handler(route):
    u=route.request.url
    if u.startswith(BASE): return route.continue_()
    if SB in u:
        if route.request.method=="OPTIONS": return route.fulfill(status=204, headers=CORS)
        if "/auth/v1/token" in u: return route.fulfill(status=200, content_type="application/json", headers=CORS, body=json.dumps({"access_token":jwt(),"refresh_token":"r","token_type":"bearer","expires_in":3600,"expires_at":int(time.time())+3600,"user":USER}))
        if "/auth/v1/user" in u: return route.fulfill(status=200, content_type="application/json", headers=CORS, body=json.dumps(USER))
        return route.fulfill(status=404, content_type="application/json", headers=CORS, body='{"message":"nf"}')
    route.abort()
with sync_playwright() as p:
    b=p.chromium.launch()
    for keep in (True, False):
        ctx=b.new_context(); ctx.route("**/*", handler); pg=ctx.new_page()
        pg.goto(BASE+"login.html"); pg.wait_for_timeout(400)
        check("remember checkbox ticked by default", pg.is_checked("#rememberMe"))
        if not keep: pg.uncheck("#rememberMe")
        pg.fill("#loginEmail","pukar@example.com"); pg.fill("#loginPassword","good.Pass_phrase42")
        pg.click("#loginForm button[type=submit]"); pg.wait_for_url("**/index.html", timeout=5000); pg.wait_for_timeout(800)
        loc=pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('sb-'))"); ses=pg.evaluate("Object.keys(sessionStorage).filter(k=>k.startsWith('sb-'))")
        check(f"keep={keep}: login stored in {'localStorage' if keep else 'sessionStorage only'}", (len(loc)==1 and not ses) if keep else (not loc and len(ses)==1), (loc,ses))
        # "close the browser": new page in the same context shares localStorage, not sessionStorage
        pg2=ctx.new_page(); pg2.goto(BASE+"index.html"); pg2.wait_for_timeout(1200)
        logged = pg2.locator(".profile-pic").count()==1 and not pg2.is_visible(".login-btn")
        check(f"keep={keep}: after reopening the site the visitor is {'still logged in' if keep else 'logged out'}", logged==keep, logged)
    b.close()
print(f"{sum(res)}/{len(res)} passed")
sys.exit(0 if all(res) else 1)
