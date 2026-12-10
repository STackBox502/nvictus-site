import os, json
from playwright.sync_api import sync_playwright
# Projects space: create, fill from free text, pick saved references, build, restart, clear, duplicate, delete, persist.
# Gallery and reference picker stay inside the app. Blocked browser dialogs (alert/confirm/prompt/print) are never used.
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 1400}, accept_downloads=True)
    p = ctx.new_page(); errors = []; p.on("pageerror", lambda e: errors.append(str(e)))
    # any native dialog is a failure: the Claude viewer refuses them
    p.add_init_script("for (const k of ['alert','confirm','prompt','print']) window[k]=()=>{throw Error('native '+k+' used')}")
    p.on("dialog", lambda d: errors.append('native dialog: ' + d.message))
    p.goto("http://localhost:3187")
    # Projects opens first and adopts the current work as a project
    assert not p.locator('#projects').is_hidden()
    assert p.locator('#pjList .pjitem').count() == 1
    # New project via the in-page prompt
    p.click('#pjNew'); assert not p.locator('#pmModal').is_hidden()
    p.fill('#pmInput', 'Sylvania test'); p.click('#pmFoot button.primary')
    assert p.locator('#pmModal').is_hidden() and p.locator('#pjList .pjitem').count() == 2
    assert p.input_value('#pjName') == 'Sylvania test' and p.inner_text('#heading') == 'Sylvania test'
    # free text fills the fields, matches the saved lot and the plan
    p.fill('#pjDetails', '6807 Sylvania No 4 Rd 40258, 61 x 284, R-1, asking $38k, build 680677VR, rental for a family')
    p.click('#pjFill')
    msg = p.inner_text('#pjFillMsg'); assert 'address' in msg and 'lot size' in msg and 'zoning' in msg and 'plan' in msg, msg
    assert p.input_value('#pjAddress').lower().startswith('6807 sylvania')
    assert p.input_value('#pjZip') == '40258' and p.input_value('#pjZoning') == 'R-1'
    assert p.input_value('#pjW') == '61' and p.input_value('#pjD') == '284' and p.input_value('#pjAsk') == '$38,000'
    assert '680677VR' in p.inner_text('#pjPlan')
    # build: lot with R-1 setbacks, real layout of the plan, placement result
    p.click('#pjBuild'); p.wait_for_function("!document.querySelector('#pjBuild').disabled")
    steps = p.inner_text('#pjSteps'); assert 'Lot drawn 61 × 284' in steps and 'R-1' in steps and 'Plan 680677VR' in steps, steps
    assert p.evaluate('s.layout.id') == '680677VR' and p.evaluate('s.lot.w') == 61 and p.evaluate('s.lot.right') == 30
    assert not p.locator('#site').is_hidden() and 'Built:' in p.inner_text('#notice')
    p.click('[data-page=projects]'); assert 'Plan 680677VR' in p.inner_text('#pjSteps')
    # reference picker: browse saved homes, use one in the project
    p.click('#pjChoose'); assert p.locator('.refpick .homecard').count() == 39
    p.fill('.refpick input', '420163'); assert p.locator('.refpick .homecard').count() == 1
    p.click('.refpick .homecard button[data-act=choose]'); assert '420163WNT' in p.inner_text('#pjPlan')
    # saved lots tab in the picker
    p.click('#pjChooseLot'); assert p.locator('.refpick .lotcard').count() >= 10
    p.click('.refpick .lotcard:has-text("Utica") button[data-act=lot]'); assert 'Utica' in p.input_value('#pjAddress')
    # gallery of the publisher images, inside the app, with filters and keyboard
    p.click('#pjGallery'); g = p.locator('.gallery')
    assert g.count() == 1 and p.locator('.gallery .strip .th').count() >= 5
    first = p.get_attribute('.gallery .stage img', 'src'); assert first.startswith('plans/420163WNT/'), first
    p.wait_for_function("document.querySelector('.gallery .stage img')&&document.querySelector('.gallery .stage img').naturalWidth>0")
    p.keyboard.press('ArrowRight'); assert '2 of' in p.inner_text('.gallery .cap')
    p.click('.gallery .chips button:has-text("Floor plans")'); assert 'Floor plan' in p.inner_text('.gallery .cap')
    assert p.evaluate("[...document.querySelectorAll('#pmModal a[href^=http]')].length") == 0, 'no links out'
    p.keyboard.press('Escape'); assert p.locator('#pmModal').is_hidden()
    # every saved plan has publisher images stored with the app
    assert p.evaluate("allHomes().filter(h=>!h.mine).every(h=>galleryFor(h.id).length>=2)")
    # homes cards: Drawings opens the gallery in place of the website
    p.click('[data-page=lot]'); p.fill('#lsSearch', '100381GHR')
    assert p.locator('#lsHomes a[target=_blank]').count() == 0
    p.click('#lsHomes .homecard button[data-act=gallery]'); assert 'plans/100381GHR/' in p.get_attribute('.gallery .stage img', 'src')
    p.click('#pmClose')
    # design references study note also opens the gallery
    p.click('[data-page=refs]')
    assert p.evaluate("[...document.querySelectorAll('#refs a[href*=architecturaldesigns]')].length") == 0
    # header Saved references button
    p.click('#pjRefs'); assert p.locator('.refpick').count() == 1; p.click('#pmClose')
    # restart plan keeps the lot and notes, drops the plan
    p.click('[data-page=projects]'); p.fill('#pjNotes', 'keep me');
    p.click('#pjRestart'); p.click('#pmFoot button.primary')
    assert p.evaluate('s.layout') is None and p.evaluate('s.lot.w') == 61 and p.input_value('#pjNotes') == 'keep me'
    assert 'No plan chosen' in p.inner_text('#pjPlan')
    # cancel on clear leaves it alone; confirm clears
    p.click('#pjClear'); p.click('#pmFoot button:has-text("Cancel")'); assert p.evaluate('s.lot.w') == 61
    p.click('#pjClear'); p.click('#pmFoot button.primary'); assert p.evaluate('s.lot') is None and p.input_value('#pjAddress') == ''
    assert p.input_value('#pjName') == 'Sylvania test', (p.input_value('#pjName'), p.evaluate('s.title'))
    # duplicate, switch, delete
    p.fill('#pjAddress', '123 Test St'); p.click('#pjDup'); assert p.locator('#pjList .pjitem').count() == 3
    assert p.input_value('#pjName') == 'Copy of Sylvania test' and p.input_value('#pjAddress') == '123 Test St'
    p.click('#pjDelete'); p.click('#pmFoot button.primary'); assert p.locator('#pjList .pjitem').count() == 2
    # switching projects swaps the whole workspace
    p.click('#pjList .pjitem:has-text("Studio house")'); assert p.input_value('#pjName') == 'Studio house'
    p.click('#pjList .pjitem:has-text("Sylvania test")'); assert p.input_value('#pjAddress') == '123 Test St'
    # saved homes save-as uses the in-page prompt
    p.click('[data-page=lot]'); p.fill('#lsSearch', '680677VR'); p.click('#lsHomes .homecard button[data-act=render]')
    p.click('#floorBar button[data-a=save]') if p.locator('#floorBar button[data-a=save]').count() else p.click('#floorBar button:has-text("Save as my plan")')
    p.fill('#pmInput', 'My 680677 copy'); p.click('#pmFoot button.primary')
    assert p.evaluate("s.homes.some(h=>h.name==='My 680677 copy')")
    # removing a saved lot uses the in-page confirm
    p.click('[data-page=lot]'); n = p.locator('#lsLots .lotcard').count()
    p.click('#lsLots .lotcard >> nth=0 >> button[data-act=del]'); p.click('#pmFoot button.primary'); assert p.locator('#lsLots .lotcard').count() == n - 1
    # print: hands over a printable HTML file inside Claude; here print() is blocked, so simulate the viewer
    p.evaluate("window.claude={use:()=>Promise.resolve(null)}")
    with p.expect_download() as d: p.click('#printTop')
    assert d.value.suggested_filename.endswith('drawing set.html')
    # persistence across reload: projects and the active one come back
    p.wait_for_timeout(900); p.reload(); p.wait_for_timeout(300)
    assert p.locator('#pjList .pjitem').count() == 2 and p.input_value('#pjName') == 'Sylvania test' and p.input_value('#pjAddress') == '123 Test St'
    assert errors == [], errors
    b.close()
print('projects ok')
