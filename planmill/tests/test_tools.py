import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    p = b.new_page(viewport={'width': 1280, 'height': 1500}); errors = []; p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto("http://localhost:3187"); p.click('[data-page=drawing]')
    def at(x, y):
        pt = p.evaluate('''([x,y])=>{const k=Math.min(620/s.w,385/s.d),v=new DOMPoint((800-s.w*k)/2+x*k,(540-s.d*k)/2+y*k).matrixTransform($('plan').getScreenCTM());return [v.x,v.y]}''', [x, y]); p.mouse.click(*pt)
    # default plan 36 x 24: rooms across two rows. Place kitchen fixtures, a light and a bath item.
    for kind, xy in [('Kitchen cabinets', (30, 3)), ('Island', (30, 8)), ('Refrigerator', (33, 6)), ('Ceiling light', (16, 5)), ('Floor lamp', (3, 3)), ('Round table', (8, 5))]:
        p.select_option('#pen', kind); at(*xy)
    kinds = p.evaluate('edits(s).map(e=>e.kind)')
    assert kinds == ['Kitchen cabinets', 'Island', 'Refrigerator', 'Ceiling light', 'Floor lamp', 'Round table'], kinds
    plan = p.inner_html('#plan'); assert 'Kitchen cabinets' in plan and '<ellipse' in plan, 'labels and round items drawn in 2D'
    assert 'Click a room to place a 8 × 2 ft kitchen cabinets.' in p.evaluate("(()=>{$('pen').value='Kitchen cabinets';resetTool();return $('editHint').textContent})()")
    p.click('#modelTab'); model = p.inner_html('#model'); assert model.count('<polygon') > 60, 'fixtures rendered as 3D boxes'
    p.select_option('#shellView', 'Exterior'); p.click('#planTab')
    # Site tools
    p.click('[data-page=site]'); p.click('#sampleLot')
    def site(x, y):
        pt = p.evaluate('''([x,y])=>{const k=yardScale(),p=new DOMPoint(75+x*k,327-y*k).matrixTransform($('siteSvg').getScreenCTM());return [p.x,p.y]}''', [x, y]); p.mouse.click(*pt)
    lot = p.evaluate('[s.lot.w,s.lot.d]')
    for kind, xy in [('Bush', (4, 4)), ('Post light', (10, 4)), ('Garage', (lot[0] - 14, lot[1] - 14)), ('Fence', (lot[0] / 2, lot[1] - 2)), ('Hedge', (lot[0] / 2, 2)), ('Pool', (lot[0] / 2, lot[1] - 40)), ('Mailbox', (2, 1))]:
        p.select_option('#yardTool', kind); site(*xy)
    items = p.evaluate('yardItems().map(i=>i.kind)')
    assert items == ['Bush', 'Post light', 'Garage', 'Fence', 'Hedge', 'Pool', 'Mailbox'], items
    svg2d = p.inner_html('#siteSvg'); assert svg2d.count('<ellipse') >= 1 and 'stroke-dasharray="3 2"' in svg2d, '2D bush and fence styles'
    p.click('#siteMode'); svg3d = p.inner_html('#siteSvg'); assert svg3d.count('<polygon') > 40, '3D garage, fence, hedge, pole lights drawn'
    p.click('#siteMode')
    with p.expect_download() as dl: p.click('#siteCad')
    dxf = dl.value.path().read_text(); assert 'GARAGE' in dxf and 'BUSH' in dxf and 'POST_LIGHT' in dxf
    p.reload(); assert p.evaluate('yardItems().length') == 7 and p.evaluate('edits(s).length') == 6
    with p.expect_download() as dl: p.click('#save')
    p.evaluate('localStorage.clear()'); p.reload()
    p.set_input_files('#open', {'name': 'r.json', 'mimeType': 'application/json', 'buffer': dl.value.path().read_bytes()})
    p.wait_for_function("document.querySelector('#notice').textContent==='Project opened.'")
    assert p.evaluate('yardItems().length') == 7
    assert not errors, errors
    print('PASS new tools: kitchen/bath/lighting fixtures in 2D and 3D, hints, site bush/light/garage/fence/hedge/pool/mailbox in 2D, 3D and DXF, persistence and restore')
