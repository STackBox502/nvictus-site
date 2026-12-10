import os, re
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    p = b.new_page(viewport={'width': 1280, 'height': 1500}); errors = []; p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto("http://localhost:3187")
    area = lambda: p.evaluate('s.w*s.d')
    last = lambda: p.locator('#lsChat .msg.bot').last.inner_text()
    # Render a saved reference as a plan, from the Saved homes card
    p.click('[data-page=lot]'); p.click('#lsLots .lotcard:has-text("4128 Wilshire") .pick')
    p.fill('#lsSearch', '680677VR'); p.click('#lsHomes .homecard button[data-act=render]')
    assert not p.locator('#drawing').is_hidden(), 'render opens the floor plan'
    assert p.input_value('#width') == '28' and p.input_value('#depth') == '47'
    rooms = p.evaluate('s.rooms.map(r=>r[0])')
    assert rooms[:2] == ['Living room', 'Kitchen'] and 'Primary bedroom' in rooms and 'Bedroom 3' in rooms and 'Bath' in rooms and 'Primary closet' in rooms, rooms
    assert '1316 ft²' in p.locator('#metrics').inner_text()
    assert 'Rendered 680677VR' in last() and 'Room sizes' in last()
    # Resize by square feet from the drawing-tab ask box
    p.fill('#drawAsk', 'make it bigger by 200 sq ft'); p.click('#drawAskBtn')
    assert abs(area() - 1516) < 12, area()
    assert 'Footprint now' in p.locator('#drawReply').inner_text()
    p.click('#lsShrink'); assert abs(area() - 1416) < 12, area()
    p.fill('#lsSq', '1200'); p.click('#lsSetSq'); assert abs(area() - 1200) < 12, area()
    p.fill('#drawAsk', 'width 30'); p.click('#drawAskBtn'); assert p.evaluate('s.w') == 30
    # Add and remove rooms by chat
    n = len(rooms)
    p.fill('#drawAsk', 'add a pantry and a mudroom'); p.click('#drawAskBtn')
    names = p.evaluate('s.rooms.map(r=>r[0])'); assert 'Pantry' in names and 'Mudroom' in names and len(names) == n + 2, names
    p.fill('#drawAsk', 'remove the mudroom'); p.click('#drawAskBtn')
    names = p.evaluate('s.rooms.map(r=>r[0])'); assert 'Mudroom' not in names and len(names) == n + 1
    assert '.roomrow' and p.locator('.roomrow').count() == n + 1, 'room editor stays in sync'
    # Suggestions
    p.fill('#drawAsk', 'what would you change?'); p.click('#drawAskBtn'); assert 'Suggestions' in last() or 'Nothing obvious' in last()
    p.click('#lsReview'); assert 'Suggestions' in last() or 'Nothing obvious' in last()
    # Render a duplex by chat, placed on the lot
    p.fill('#drawAsk', 'render 100303GHR on the lot'); p.click('#drawAskBtn')
    names = p.evaluate('s.rooms.map(r=>r[0])'); assert names[0].startswith('Unit A') and any(x.startswith('Unit B') for x in names), names
    assert p.evaluate('s.w') == 40 and p.evaluate('s.lot.x') >= 5 and not p.locator('#site').is_hidden()
    assert 'Placed at the front setback' in last()
    # Custom home renders too
    p.click('[data-page=lot]'); p.click('details:has(#lsAddHome) summary'); p.fill('[name=hname]', 'Clayton double 28 x 48'); p.fill('[name=hw]', '28'); p.fill('[name=hd]', '48'); p.fill('[name=hbeds]', '3'); p.fill('[name=hsq]', '1344'); p.click('#lsAddHome button')
    p.click('[data-page=drawing]'); p.fill('#drawAsk', 'render clayton double'); p.click('#drawAskBtn')
    assert p.evaluate('s.d') == 48 and 'Bedroom 3' in p.evaluate('s.rooms.map(r=>r[0])')
    # Persistence of the rendered plan
    p.reload(); assert p.evaluate('s.d') == 48 and 'Clayton' in p.locator('#heading').inner_text()
    assert not errors, errors
    print('PASS render from reference: plan program, metrics, resize by sq ft / target / width, add/remove rooms, suggestions, duplex on lot, custom home, persistence')
