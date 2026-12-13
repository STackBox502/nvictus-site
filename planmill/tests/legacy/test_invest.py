import os, json, urllib.parse
from playwright.sync_api import sync_playwright
# Deal & budget: verified money math, scopes/quotes/actual precedence, daily-update import + undo,
# Find lots on a fixtured LOJIC layer-17 response, Cottage Duplex study card, mobile width.

FIX_COUNT = {"count": 142}
FIX_PAGE = {"features": [
  {"attributes": {"OBJECTID": 1, "PARCELID": "012G01110000", "PROP_ADDRESS": "3103 PORTLAND AVE",
    "LAND_SIZE": "   0.04940", "CUR_FIRSTNAME": "AUTHORITY INC LOUISVIL", "CUR_LASTNAME": "LANDBANK",
    "CUR_NAME2": "", "CUR_PROP_CLASS": "E", "PROP_CLASS": 620, "CUR_TOTAL": 3100.0}},
  {"attributes": {"OBJECTID": 2, "PARCELID": "022F00220000", "PROP_ADDRESS": "2600 ELLIOTT AVE",
    "LAND_SIZE": "   0.11200", "CUR_FIRSTNAME": "AUTHORITY INC LOUISVIL", "CUR_LASTNAME": "LANDBANK",
    "CUR_NAME2": "", "CUR_PROP_CLASS": "E", "PROP_CLASS": 620, "CUR_TOTAL": 5200.0}}]}

def lojic_route(route):
    q = urllib.parse.parse_qs(urllib.parse.urlsplit(route.request.url).query)
    if q.get("returnCountOnly") == ["true"]:
        body = FIX_COUNT
    elif "/17/query" in route.request.url:
        body = FIX_PAGE
    else:
        body = {"features": []}
    route.fulfill(content_type="application/json", body=json.dumps(body))

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 1500})
    p = ctx.new_page(); errors = []; p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script("for (const k of ['alert','confirm','prompt','print']) window[k]=()=>{throw Error('native '+k+' used')}")
    ctx.route("**gis.lojic.org**", lojic_route)
    p.goto("http://localhost:3187")

    # --- deal math oracle (figures verified against the reviewed ledger app) ---
    p.click('#pjNew'); p.fill('#pmInput', '2303 W Chestnut St'); p.click('#pmFoot button.primary')
    p.click('[data-page=deal]')
    p.fill('#dlAsk', '35000'); p.fill('#dlSale', '240000')
    for k, v in [('closing','2000'),('conting','10000'),('monthly','500'),('months','6'),
                 ('finance','5000'),('salec','12000'),('debt','100000'),('offer','30000')]:
        p.fill('#dl_'+k, v)
    p.fill('#dlNewScope', 'Full renovation'); p.fill('#dlNewEst', '120000')
    p.click('#dlAddScope button.primary')
    card = p.locator('.scopecard').first
    card.locator('[data-k=co]').fill('Oak Builders'); card.locator('[data-k=bid]').fill('115000')
    card.locator('[data-act=addq]').click()
    p.locator('[data-act=pick]').click()          # quote beats the estimate
    p.check('#dlComplete')
    figs = p.locator('#dlFigures div b').all_inner_texts()
    assert figs == ['$182,000', '$70,000', '$58,000', '31.87%', '82.86%'], figs
    assert 'All inputs covered' in p.inner_text('#dlGaps')
    # final actual beats the selected quote
    card.locator('[data-k=act]').fill('118000')
    assert p.locator('#dlFigures div b').all_inner_texts()[0] == '$185,000'
    card.locator('[data-k=act]').fill('')
    # blank = unknown keeps totals honest
    p.fill('#dl_months', '')
    t = p.locator('#dlFigures div b').all_inner_texts(); assert t[0] == '—', t
    assert 'Holding' in p.inner_text('#dlGaps')
    p.fill('#dl_months', '6')

    # --- daily update import: updates Chestnut, creates Cecil, logs, undoes ---
    before = p.locator('#dlLedger .deal').count()
    p.click('#dlImport')
    p.fill('#upText', "2026-12-11\n1005 Cecil Ave | parcel 027E00110000 | vacant lot | asking $22,000 | offer $18k\nquote Clearing / Oak Builders $4000\nrecommendation Walk the alley first\n2303 W Chestnut St | asking $32000")
    p.click("#pmFoot button.primary")
    assert p.locator('#pmModal').is_hidden(), p.inner_text('#pmModal')
    assert p.input_value('#dlAsk') == '$32,000'
    assert p.locator('#dlFigures div b').all_inner_texts()[0] == '$179,000'
    assert p.locator('#dlLedger .deal').count() == before + 1
    log = p.inner_text('#dlLog')
    assert 'Asking price' in log and '35000' in log and '$32,000' in log and 'Cecil' in log, log
    p.locator('#dlLog [data-undo]').first.click(); p.click('#pmFoot button.primary')
    assert p.input_value('#dlAsk') == '35000'
    assert p.locator('#dlLedger .deal').count() == before
    assert 'Undone' in p.inner_text('#dlLog')

    # --- portfolio ranking shows the active deal with its returns ---
    row = p.inner_text('#dlLedger .deal.on')
    assert '31.87%' in row and '$58,000' in row, row

    # --- Cottage Duplex study card + in-app 3D viewer ---
    p.click('[data-page=projects]')
    p.fill('#pjAddress', '2303 W Chestnut St'); p.evaluate("renderProjects()")
    assert not p.locator('#pjStudy').is_hidden()
    assert 'Cottage Duplex' in p.inner_text('#pjStudy')
    p.click('#pjStudyOpen')
    fr = p.frame_locator('.cinewrap iframe')
    fr.locator('body').wait_for(timeout=20000)
    assert 'cottage/index.html' in (p.locator('.cinewrap iframe').get_attribute('src') or '')
    p.click('#pmFoot button.primary')  # back to project

    # --- Find lots on the fixtured inventory ---
    p.click('[data-page=findlots]')
    assert p.input_value('#flOwner') == 'LANDBANK'
    p.click('#flGo'); p.wait_for_function("document.querySelectorAll('#flTable tbody tr').length>0")
    msg = p.inner_text('#flMsg'); assert '142 parcels' in msg and 'not an asking price' in msg, msg
    rows = p.locator('#flTable tbody tr'); assert rows.count() == 2
    assert '3103 PORTLAND AVE' in rows.first.inner_text() and '$3,100' in rows.first.inner_text()
    rows.first.locator('[data-make]').click()
    p.wait_for_selector('#projects:not([hidden])')
    assert p.input_value('#pjAddress').lower().startswith('3103 portland')
    p.click('[data-page=findlots]')
    assert p.locator('#flTable tbody tr').first.locator('[data-open]').count() == 1  # dedupe

    # --- mobile width: no horizontal overflow on the new tabs ---
    p.set_viewport_size({'width': 390, 'height': 844})
    for tab in ['deal', 'findlots', 'projects']:
        p.click(f'[data-page={tab}]')
        over = p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        assert over <= 1, (tab, over)

    assert not errors, errors
    print('invest OK')
    b.close()
