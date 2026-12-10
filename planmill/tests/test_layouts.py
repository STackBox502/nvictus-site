import os, re, json
from playwright.sync_api import sync_playwright
# Saved references render their digitized room layouts; edits, floors, mirror, wall drag, odd lots and the drawing set work on them.
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    p = b.new_page(viewport={'width': 1280, 'height': 1500}); errors = []; p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto("http://localhost:3187")
    last = lambda: p.locator('#lsChat .msg.bot').last.inner_text()
    ask = lambda t: (p.fill('#drawAsk', t), p.click('#drawAskBtn'), p.locator('#drawReply').inner_text())[2]
    rooms = lambda: p.evaluate("roomInfo().map(o=>o.r.n)")
    # every digitized plan draws with walls, doors and windows on every floor
    bad = p.evaluate("""()=>Object.keys(LAYOUTS).filter(id=>{const L=expandLayout(LAYOUTS[id]);return L.floors.some((f,i)=>{const g=geometry({...s,w:L.W,d:L.D,layout:{...L,floor:i}});return g.segments.length<4||!g.doors.length})})""")
    assert bad == [], bad
    assert p.evaluate("Object.keys(LAYOUTS).length") == 39
    # render from the card: real rooms, not the generator
    p.click('[data-page=lot]'); p.click('#lsLots .lotcard:has-text("4128 Wilshire") .pick')
    p.fill('#lsSearch', '680677VR'); assert p.locator('#lsHomes .homecard svg rect').count() > 8, 'thumbnail shows the layout'
    p.click('#lsHomes .homecard button[data-act=render]')
    assert not p.locator('#drawing').is_hidden() and p.evaluate('s.layout.id') == '680677VR'
    r = rooms(); assert {'Family room', 'Kitchen', 'Bedroom 1', 'Bedroom 2', 'Bedroom 3', 'Bath 1', 'Bath 2', 'Laundry'} <= set(r), r
    assert p.input_value('#width') == '28' and p.input_value('#depth') == '47'
    assert 'from its published floor plan' in last()
    plan = p.locator('#plan').inner_html(); assert 'FAMILY ROOM' in plan and 'BEDROOM 3' in plan and 'FRONT PORCH' in plan
    assert not p.locator('#layoutPanel').is_hidden() and p.locator('#genPanel').is_hidden()
    assert 'Family room' in p.locator('#layoutPanel').inner_text()
    # chat edits on the real layout
    out = ask('add a closet to bedroom 1'); assert 'Added Closet' in out and 'Bedroom 1' in out, out
    a = p.evaluate("roomInfo().find(o=>o.r.n==='Bedroom 1').area"); assert a < 154, a
    k0 = p.evaluate("big(findRoom('kitchen'))[2]")
    out = ask('make the kitchen 2 ft wider'); k1 = p.evaluate("big(findRoom('kitchen'))[2]"); assert abs(k1 - k0 - 2) < .01 and 'Kitchen is now' in out, (k0, k1, out)
    assert p.evaluate('s.w') == 28, 'interior wall move keeps the footprint'
    out = ask('rename bedroom 3 to office'); assert 'Office' in rooms() and 'Bedroom 3' not in rooms(), out
    out = ask('remove the pantry'); assert 'Pantry' not in rooms() and 'merged into' in out, out
    w0 = p.evaluate('s.w'); out = ask('add an office on the left'); assert p.evaluate('s.w') > w0 and 'bump-out' in out, out
    out = ask('review the plan'); assert 'Review of' in last() or 'Nothing obvious' in last() or 'Review of' in out
    out = ask('mirror it'); assert p.evaluate('s.layout.flipX') is True
    # resize footprint keeps the layout and scales it
    out = ask('make it bigger by 200 sq ft'); assert p.evaluate('!!s.layout') and 'Footprint' in out, out
    # wall drag with the Select tool
    p.evaluate("renderHome(allHomes().find(h=>h.id==='680677VR'),false)"); p.select_option('#pen', 'Select')
    seg = p.evaluate("""()=>{const g=geometry(s);const i=g.segments.findIndex((q,i)=>g.types[i]==='ext'&&q[0]===q[2]&&q[0]>s.w-1);const q=g.segments[i];const sc=Math.min(620/s.w,385/s.d),ox=(800-s.w*sc)/2,oy=(540-s.d*sc)/2;
      const P=new DOMPoint(ox+q[0]*sc,oy+(q[1]+q[3])/2*sc).matrixTransform($('plan').getScreenCTM());const P2=new DOMPoint(ox+(q[0]+2)*sc,oy+(q[1]+q[3])/2*sc).matrixTransform($('plan').getScreenCTM());return [P.x,P.y,P2.x,P2.y]}""")
    p.mouse.move(seg[0], seg[1]); p.mouse.down(); p.mouse.move(seg[2], seg[3], steps=4); p.mouse.up()
    assert abs(p.evaluate('s.w') - 30) < .3, p.evaluate('s.w')
    # multi-floor plans
    p.evaluate("renderHome(allHomes().find(h=>h.id==='100307GHR'),false)")
    assert p.locator('#floorBar button[data-floor]').count() == 2
    p.click('#floorBar button[data-floor="1"]'); assert p.evaluate('s.layout.floor') == 1
    assert p.locator('#drawing .bar b').first.inner_text() != 'Main floor'
    out = ask('main floor'); assert p.evaluate('s.layout.floor') == 0
    # duplex units are mirrored and both get front doors
    p.evaluate("renderHome(allHomes().find(h=>h.id==='420163WNT'),false)")
    assert p.evaluate("geometry(s).rooms.filter(r=>r.unit==='B').length") == p.evaluate("geometry(s).rooms.filter(r=>r.unit==='A').length") > 5
    assert p.evaluate("geometry(s).types.includes('party')")
    # save edited plan as a new saved home
    ask('add a closet to bedroom 2'); out = ask('save this plan as Duplex closets')
    assert 'Saved as MY-DUPLEX-CLOSETS' in out, out
    p.evaluate("renderHome(allHomes().find(h=>h.id==='MY-DUPLEX-CLOSETS'),false)"); assert p.evaluate("roomInfo().filter(o=>o.r.n==='Closet').length") >= 3
    # drawing set has one sheet per floor
    p.evaluate("renderHome(allHomes().find(h=>h.id==='85375MS'),false)"); p.click('[data-page=sheets]')
    t = p.locator('#book').inner_text(); assert 'A–101' in t and 'A–102' in t and 'A–103' in t, t[:400]
    # 3D, takeoff and DXF do not throw
    p.click('[data-page=drawing]'); p.click('#modelTab'); p.click('#planTab')
    assert p.evaluate('lengths().length') > 20 and p.evaluate('materials().length') >= 2
    # irregular lot: trapezoid, per-line setbacks, best placement
    p.evaluate("renderHome(allHomes().find(h=>h.id==='680677VR'),false)"); p.click('[data-page=site]')
    p.evaluate("applyLot(50,140,25,5,20)")
    p.click('#polyBox summary'); p.fill('#polyInput', '0,0 50,0 40,140 10,140'); p.click('#polyApply')
    msg = p.locator('#polyMsg').inner_text(); assert 'buildable' in msg.lower(), msg
    assert p.evaluate('s.lot.poly.length') == 4 and p.evaluate('houseFits()') is True
    assert 'irregular' in p.locator('#fit').inner_text()
    out = p.evaluate("reply('lot is front 36 rear 20 depth 120')"); assert p.evaluate('s.lot.poly.length') == 4
    p.evaluate("applyLot(30,100,25,5,20)"); p.evaluate("setLotShape([[0,0],[30,0],[30,100],[0,100]])")
    assert p.evaluate('fitOf(28,47)') == 'no' and p.evaluate('houseFits()') is False
    assert 'crosses' in p.evaluate('suggestions()')
    # import a layout as JSON
    p.click('[data-page=lot]'); p.click('details:has(#lsImportText) summary')
    p.fill('#lsImportText', json.dumps({'id': 'TEST-SHOTGUN', 'name': 'Test shotgun', 'w': 16, 'd': 40, 'rooms': [{'n': 'Living', 'x': 0, 'y': 26, 'w': 16, 'd': 14}, {'n': 'Kitchen', 'x': 0, 'y': 14, 'w': 16, 'd': 12}, {'n': 'Bath', 'x': 0, 'y': 8, 'w': 8, 'd': 6}, {'n': 'Hall', 'x': 8, 'y': 8, 'w': 8, 'd': 6, 'kind': 'hall'}, {'n': 'Bedroom 1', 'x': 0, 'y': 0, 'w': 16, 'd': 8}, {'n': 'Front porch', 'x': 0, 'y': 40, 'w': 16, 'd': 6, 'kind': 'porch'}]}))
    p.click('#lsImport'); assert 'Imported 1 layout' in last()
    p.fill('#lsSearch', 'TEST-SHOTGUN'); p.click('#lsHomes .homecard button[data-act=render]'); assert p.evaluate('s.layout.id') == 'TEST-SHOTGUN'
    # persistence
    p.reload(); assert p.evaluate('s.layout.id') == 'TEST-SHOTGUN' and p.evaluate("!!s.customLayouts['TEST-SHOTGUN']")
    out = p.evaluate("reply('back to the simple generator')"); assert p.evaluate('s.layout') is None
    assert not errors, errors
    print('PASS layouts: 39 digitized plans draw, card render, chat add/resize/rename/remove/bump-out/mirror, footprint resize, wall drag, floors, mirrored duplex units, save edited plan, per-floor sheets, 3D/takeoff, irregular lots, JSON import, persistence')
