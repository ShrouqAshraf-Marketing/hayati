import pathlib,json,subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8765','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1); URL='http://localhost:8765/'
old=pathlib.Path('/home/claude/hayati/t.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    # 1) make a backup with the OLD app (test data only)
    o=b.new_page(); o.goto(old); o.wait_for_timeout(500)
    o.evaluate("""()=>{put({t:'tx',kind:'مصروف',amount:50,cat:'طعام',date:today(),note:'اختبار'});put({t:'journal',cat:JCATS[0],date:today(),text:'مذكرة اختبار',img:'data:image/jpeg;base64,'+'A'.repeat(100000)});put({t:'task',title:'اختبار',due:today(),prio:'عالية',repeat:'بدون'});saveDay({...dayRec(),salawat:7});saveS({city:'السويس'})}""")
    backup=o.evaluate("JSON.stringify({app:'hayati',v:1,records:recs})"); pathlib.Path('test/old-backup.json').write_text(backup)
    # 2) restore it in the new app
    cx=b.new_context(viewport={'width':400,'height':850},accept_downloads=True); cx.grant_permissions(['notifications'],origin='http://localhost:8765')
    pg=cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and 'TUNNEL' not in m.text and errs.append(m.text))
    ready=lambda:(pg.wait_for_selector('nav a'),)
    pg.goto(URL); ready()
    pg.evaluate("location.hash='settings'"); pg.set_input_files('#restore','test/old-backup.json'); pg.wait_for_timeout(800); pg.reload(); ready()
    print('restore identical:',pg.evaluate('recs')==json.loads(backup)['records'],len(json.loads(backup)['records']))
    # 3) more than 1000 records, then export again
    pg.evaluate("()=>{for(let i=0;i<1500;i++)put({t:'hours',date:'2020-01-01',hours:1})}"); pg.wait_for_timeout(2500); pg.reload(); ready()
    print('after 1500 more:',pg.evaluate('Object.keys(recs).length'))
    pg.evaluate("location.hash='settings'")
    with pg.expect_download() as d: pg.click('[data-a=backup]')
    j=json.loads(pathlib.Path(d.value.path()).read_text()); print('exported:',len(j['records']))
    for a in ['csv','pdf']:
        with pg.expect_download() as d: pg.click(f'[data-a={a}]')
        print(a,pathlib.Path(d.value.path()).stat().st_size)
    # 4) offline
    pg.evaluate('navigator.serviceWorker.ready.then(()=>1)'); pg.wait_for_timeout(1000); cx.set_offline(True); pg.reload(); ready(); print('offline reload ok:',pg.locator('nav a').count())
    for s in ['today','finance','tasks','deen','work','study','bills','calendar','alerts','review','assistant','settings','more']:
        pg.evaluate(f"location.hash='{s}'"); pg.wait_for_timeout(100)
        if pg.evaluate('document.documentElement.scrollWidth')>400: print('OVERFLOW',s)
    # 5) assistant
    for q in ['صرفت ١٥٠ جنيه مواصلات سجلهم','قبضت 5000','ضيفي مهمة أكلم العميل بكرة','عندي مقابلة يوم الخميس الساعة 5','عايزة أوفر 1000 جنيه الشهر ده','اكتبي في مذكراتي: يوم حلو','صرفت كام الأسبوع ده؟','إيه الفواتير اللي قرب ميعادها؟','رتب لي مهام بكرة','إيه المهام المتأخرة؟','اعمل لي جدول مذاكرة للأسبوع','أقدر أشتري حاجة بـ 500؟','كلام عشوائي']:
        r=pg.evaluate('q=>answer(q)',q); print(q,'→',r['reply'].split('\n')[0],[a.get('data',a.get('text')) for a in r['actions']])
    pg.evaluate("location.hash='assistant'"); pg.wait_for_timeout(100); pg.fill('#q','صرفت 20 قهوة'); pg.click('#chat button')
    n=pg.evaluate("all('tx').length"); pg.click('[data-a=yes]'); print('confirm adds:',pg.evaluate("all('tx').length")-n)
    # 6) notification and installability
    pg.evaluate("notify('اختبار')"); pg.wait_for_timeout(500); print('notifications:',pg.evaluate('Notification.permission'),pg.evaluate('navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(a=>a.length)'))
    cdp=cx.new_cdp_session(pg); print('installability errors:',cdp.send('Page.getInstallabilityErrors')['installabilityErrors'])
    pg.evaluate("location.hash='today'"); pg.wait_for_timeout(4500); pg.screenshot(path='test/m.png')
    print('errors',errs); b.close()
srv.terminate()
