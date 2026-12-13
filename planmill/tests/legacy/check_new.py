import os
from playwright.sync_api import sync_playwright
import fitz
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page();p.set_default_timeout(9000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://localhost:3187');p.click('[data-page=site]')
 for k,v in dict(w=60,d=100,front=20,rear=10,left=5,right=5,x=7,y=20).items():p.fill('#lot_'+k,str(v))
 p.click('#parcel button');assert 'Footprint fits' in p.inner_text('#fit')
 p.click('[data-page=refs]');assert p.locator('#study option').count()==39
 p.select_option('#study','85338MS');assert '20′ wide' in p.inner_text('#studyNote')
 p.set_input_files('#upload','tests/sample.pdf');p.wait_for_selector('#importer',state='visible');p.fill('#pages','3,4');p.click('#keep')
 try:p.wait_for_function("document.querySelectorAll('#library option').length===2")
 except: print(p.inner_text('#feedback'),errors);raise
 p.select_option('#library','0');p.click('#calibrate');tr=p.locator('#trace')
 def point(x,y):tr.click(position={'x':x,'y':y})
 point(50,100);point(150,100);p.click('#wall');point(50,100);point(150,100)
 assert '10′' in p.inner_text('#walls')
 p.click('#endpoint');point(150,100);point(250,100);assert '20′' in p.inner_text('#walls')
 p.fill('#rev','Move the office wall.');p.click('[data-page=estimate]');p.select_option('#quantitySource','0');assert p.locator('#bom tr').first.locator('td').nth(1).inner_text()=='16'
 p.click('[data-page=sheets]');p.pdf(path='tests/printed-set.pdf',prefer_css_page_size=True);doc=fitz.open('tests/printed-set.pdf');print('Printed pages',len(doc));assert len(doc)==5
 p.reload();p.click('[data-page=refs]');assert p.locator('#library option').count()==2;assert '20′' in p.inner_text('#walls')
 assert not errors,errors
 print('Verified actual sample PDF import, two sheets, 39 studies, site, calibration, trace edit, quantity source, saved reload and print.')
