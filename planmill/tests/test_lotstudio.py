import os, json
from playwright.sync_api import sync_playwright

ADDR = {"features": [{"attributes": {"FULL_ADDRESS": "6313 UTICA RD", "PARCELID": "336900470000", "ZIPCODE": "40214", "ZONING_CODE": "R4", "ZONE_NAME": "DIXIE", "DISTRICT_ABBR": "N", "OVERLAYS_NAME": " ", "HISTDIST_NAME": " ", "PRESDIST_NAME": " ", "URBRENEW_NAME": " ", "NH_NAME": " ", "MUNI_NAME": "LOUISVILLE", "LATITUDE": 38.1622095, "LONGITUDE": -85.80393597, "COUNDIST": 12, "FIREDIST": "PLEASURE RIDGE PARK"}, "geometry": {"x": 1193648.75, "y": 244919.70}}]}
# 70 x 137 ft rectangle rotated 30 degrees, area 9,590 sq ft
import math
c, sn = math.cos(math.radians(30)), math.sin(math.radians(30))
ring = [[1193600 + x * c - y * sn, 244900 + x * sn + y * c] for x, y in [(0, 0), (70, 0), (70, 137), (0, 137), (0, 0)]]
PARCEL = {"features": [{"attributes": {"PARCELID": "336900470000", "PIN": "123", "SHAPE.AREA": 9590.0, "SHAPE.LEN": 414.0}, "geometry": {"rings": [ring]}}]}
FLOOD = {"features": []}

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    p = b.new_page(); errors = []; p.on("pageerror", lambda e: errors.append(str(e)))
    def route(r):
        u = r.request.url
        body = ADDR if 'OpenDataAddresses' in u else PARCEL if 'OpenDataPVA' in u else FLOOD
        r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(body))
    p.route("**/gis.lojic.org/**", route); p.route("**/hazards.fema.gov/**", route)
    p.goto("http://localhost:3187")
    p.click('[data-page=lot]')
    assert p.locator('#lsLots .lotcard').count() == 12, 'seeded 12 saved lots'
    assert p.locator('#lsHomes .homecard').count() == 39, 'all 39 plan studies as cards'
    assert p.locator('#lsHomes .fit.unknown').count() == 39
    # load a saved lot with dimensions
    p.click('#lsLots .lotcard:has-text("6807 Sylvania") .pick')
    assert p.input_value('#lot_w') == '60' and p.input_value('#lot_d') == '270'
    assert p.input_value('#lot_left') == '15' and p.input_value('#lot_right') == '30' and p.input_value('#lot_front') == '15' and p.input_value('#lot_rear') == '25', 'R-1: 15 min each side, 45 total'
    assert 'Loaded 6807 Sylvania' in p.locator('#lsChat .msg.bot').last.inner_text()
    assert p.locator('#lsHomes .fit:text-is("Fits")').count() == 2, 'only the 15-ft-wide plans fit 61 ft of R-1 frontage'
    # only plans that fit filter
    fits = p.locator('#lsHomes .fit:text-is("Fits")').count()
    p.click('#lsFitOnly'); assert p.locator('#lsHomes .homecard').count() == fits and 'only plans that fit' in p.locator('#lsHomeCount').inner_text()
    p.click('#lsFitOnly'); assert p.locator('#lsHomes .homecard').count() == 39
    # Use footprint and Add to lot
    p.fill('#lsSearch', '680677VR'); assert p.locator('#lsHomes .homecard').count() == 1
    p.click('#lsHomes .homecard button[data-act=place]')
    assert p.input_value('#width') == '28' and p.input_value('#depth') == '47'
    assert not p.locator('#site').is_hidden(), 'Add to lot opens Lot & site'
    assert 'crosses' in p.locator('#fit').inner_text().lower(), 'a 28-ft house does not fit R-1 side yards on a 60-ft lot'
    p.click('[data-page=lot]')
    assert 'does not fit' in p.locator('#lsChat .msg.bot').last.inner_text()
    # chat sets lot, zoning and form
    p.fill('#lsInput', 'Lot is 40 x 120, zoned R-5, traditional neighborhood. Sewer at the street.'); p.click('#lsSend')
    last = p.locator('#lsChat .msg.bot').last.inner_text()
    assert 'Lot set to 40 × 120' in last and 'sides 3' in last and 'rear 5' in last and 'MSD' in last, last
    assert p.input_value('#lot_w') == '40' and p.input_value('#lsZoning') == 'R-5' and p.input_value('#lsForm') == 'TN'
    p.click('[data-ask="Which plans fit this lot?"]'); assert 'Buildable rectangle 34 × 100' in p.locator('#lsChat .msg.bot').last.inner_text()
    p.fill('#lsInput', 'tell me about Utica'); p.click('#lsSend'); assert '6313 Utica Rd' in p.locator('#lsChat .msg.bot').last.inner_text()
    # LOJIC lookup (mocked) → record, apply parcel
    p.fill('#lsAddress', '6313 Utica Road'); p.click('#lsPull')
    p.wait_for_function("document.querySelector('#lsStatus').textContent.startsWith('LOJIC record loaded')")
    rec = p.locator('#lsRecord').inner_text()
    assert '336900470000' in rec and 'R-4' in rec and 'Neighborhood' in rec and '9,590' in rec and '70 × 137' in rec, rec
    assert p.input_value('#lsZoning') == 'R-4'
    p.click('#lsApplyParcel'); assert p.input_value('#lot_w') == '70' and p.input_value('#lot_d') == '137' and p.input_value('#lot_rear') == '25'
    # save lot + custom home, persistence across reload
    p.click('#lsSaveLot'); assert p.locator('#lsLots .lotcard').count() == 12, 'Utica updated in place, not duplicated'
    assert 'Updated 6313 UTICA RD' in p.locator('#lsChat .msg.bot').last.inner_text()
    p.click('details:has(#lsAddHome) summary'); p.fill('[name=hname]', 'Clayton 28 x 48'); p.fill('[name=hw]', '28'); p.fill('[name=hd]', '48'); p.click('#lsAddHome button')
    assert p.locator('#lsHomes .homecard').count() == 40
    p.reload(); p.click('[data-page=lot]')
    assert p.locator('#lsHomes .homecard').count() == 40 and p.input_value('#lot_w') == '70' and p.locator('#lsChat .msg').count() > 5
    assert '336900470000' in p.locator('#lsRecord').inner_text()
    # saved JSON round-trips through strict check()
    with p.expect_download() as dl: p.click('#save')
    data = json.loads(dl.value.path().read_text())
    assert len(data['lots']) == 12 and len(data['homes']) == 1 and data['lotMeta']['parcel'] == '336900470000'
    p.evaluate("localStorage.clear()"); p.reload()
    p.set_input_files('#open', {'name': 'r.json', 'mimeType': 'application/json', 'buffer': dl.value.path().read_bytes()})
    p.wait_for_function("document.querySelector('#notice').textContent==='Project opened.'")
    p.click('[data-page=lot]'); assert p.locator('#lsHomes .homecard').count() == 40
    # lookup failure path is graceful
    p.unroute("**/gis.lojic.org/**"); p.route("**/gis.lojic.org/**", lambda r: r.abort())
    p.fill('#lsAddress', '1 Nowhere St'); p.click('#lsPull')
    p.wait_for_function("document.querySelector('#lsStatus').textContent.startsWith('Could not reach LOJIC')")
    # mobile width
    p.set_viewport_size({'width': 390, 'height': 844}); assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print('PASS lot studio: seeded lots/homes, load lot, fit badges, filter, use/add to lot, chat parsing, LOJIC lookup + parcel dims, save lot, custom home, persistence, JSON round-trip, graceful failure, mobile width')
