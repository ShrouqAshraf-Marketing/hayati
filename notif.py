import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8766','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
with sync_playwright() as p:
    try:
        cx=p.chromium.launch_persistent_context('/tmp/claude-0/-home-claude/34340360-3db9-5cf6-a6c7-4453106f0704/scratchpad/prof',channel='chromium')
        cx.grant_permissions(['notifications'],origin='http://localhost:8766'); pg=cx.new_page(); pg.goto('http://localhost:8766/'); pg.wait_for_selector('nav a')
        pg.evaluate("notify('اختبار')"); pg.wait_for_timeout(1500); print(pg.evaluate('Notification.permission'),pg.evaluate('navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(a=>a.map(n=>n.body))'))
    except Exception as e: print(str(e)[:300])
srv.terminate()
