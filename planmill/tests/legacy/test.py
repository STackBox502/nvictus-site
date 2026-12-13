import os
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(); errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
 p.goto("http://localhost:3187"); p.click('[data-page=drawing]')
 assert p.locator('#heading').inner_text()=="Studio house"
 p.fill('#brief','40 by 28 ft with two bedrooms, a kitchen, a living room and a bath')
 p.click('#read');assert p.locator('.roomrow').count()==5
 p.click('#generate');assert '1120 ft²' in p.locator('#metrics').inner_text()
 p.select_option('#scheme','down');p.click('#generate')
 p.click('[data-page=estimate]');assert p.locator('#bom tr').count()==2
 q=p.locator('#bom tr td:nth-child(3)').all_text_contents()
 p.click('[data-page=quotes]')
 for j,v in enumerate(['4.50','10','20'],1):p.fill(f'[data-i="0"][data-j="{j}"]',v)
 assert p.locator('#total0').inner_text()==f'${int(q[0])*4.5+int(q[1])*10+20:,.2f}'
 for sel,match in [('#quotes .rfq','Pieces requested'),('#save','"rooms"'),('#cad','WALL_CENTERLINES'),('#offline','<!doctype html>')]:
  with p.expect_download() as dl:p.click(sel)
  assert match in dl.value.path().read_text()
  if sel=='#save':file=dl.value.path()
 p.reload();assert '1120 ft²' in p.locator('#metrics').inner_text()
 p.set_input_files('#open',{'name':'restore.json','mimeType':'application/json','buffer':file.read_bytes()})
 p.wait_for_function("document.querySelector('#notice').textContent==='Project opened.'")
 p.set_viewport_size({'width':390,'height':844})
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 fresh=b.new_context(offline=True);p=fresh.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(open('index.html',encoding='utf-8').read());assert p.locator('#heading').inner_text()=='Studio house'
 assert not errors,errors
 print('PASS brief parsing, five-room layout, orientation, takeoff, delivered comparison, RFQ/JSON/DXF/offline downloads, persistence, restore, mobile width, offline start')
