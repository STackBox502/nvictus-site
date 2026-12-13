import os
from playwright.sync_api import sync_playwright
# Button audit: every visible button on every tab is clicked once. None may throw, and none may use
# alert/confirm/prompt/print, which the Claude viewer refuses.
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1360, 'height': 1500}, accept_downloads=True)
    p = ctx.new_page(); errors = []; p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script("for (const k of ['alert','confirm','prompt','print']) window[k]=()=>{throw Error('native '+k+' used')}")
    p.on("dialog", lambda d: (errors.append('native dialog: ' + d.message), d.dismiss()))
    p.on("popup", lambda pg: errors.append('opened a new window: ' + pg.url))
    p.goto("http://localhost:3187")
    # give the project a lot and a plan so the lot, site and sheet buttons have something to act on
    p.fill('#pjDetails', '4128 Wilshire Ave 40216, 50 x 150, R-5, build 680677VR'); p.click('#pjFill'); p.click('#pjBuild')
    p.wait_for_function("!document.querySelector('#pjBuild').disabled")
    skip = {'pjDelete', 'pjClear', 'pjRestart', 'lsPull', 'pjLojic', 'pjNew'}  # covered in test_projects; LOJIC needs the network
    clicked = 0; tabs = p.eval_on_selector_all('nav.tabs [data-page]', 'e=>e.map(x=>x.dataset.page)')
    for tab in tabs:
        p.click(f'[data-page={tab}]')
        n = p.evaluate(f"document.querySelectorAll('#{tab} button').length")
        for i in range(n):
            if not p.locator('#pmModal').is_hidden(): p.click('#pmClose')
            if p.locator(f'#{tab}').is_hidden(): p.click(f'[data-page={tab}]')
            btn = p.locator(f'#{tab} button').nth(i)
            if btn.count() == 0 or not btn.is_visible() or not btn.is_enabled(): continue
            bid = btn.get_attribute('id') or ''
            if bid in skip or btn.get_attribute('data-act') in ('del', 'delhome') or btn.get_attribute('data-del') or btn.get_attribute('data-undo'): continue
            label = (btn.inner_text() or bid)[:40]
            before = len(errors)
            try:
                with p.expect_download(timeout=800) as d: btn.click(timeout=3000)
            except Exception:
                pass
            clicked += 1
            if len(errors) > before: errors[-1] = f'[{tab}] "{label}": {errors[-1]}'
    # header buttons
    for sel in ['#pjRefs', '#global3', '#cad', '#save', '#printTop']:
        if not p.locator('#pmModal').is_hidden(): p.click('#pmClose')
        try:
            with p.expect_download(timeout=1500): p.click(sel)
        except Exception: pass
        clicked += 1
    assert clicked > 120, clicked
    assert errors == [], errors
    b.close()
print('PASS buttons: %d buttons clicked across %d tabs and the header, no errors, no native dialogs, no popups' % (clicked, len(tabs)))
