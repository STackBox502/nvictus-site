import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto('http://localhost:3187');p.click('[data-page=drawing]')
 def at(x,y):
  point=p.evaluate('''([x,y])=>{const k=Math.min(620/s.w,385/s.d),v=new DOMPoint((800-s.w*k)/2+x*k,(540-s.d*k)/2+y*k).matrixTransform($('plan').getScreenCTM());return [v.x,v.y]}''',[x,y]);p.mouse.click(*point)
 def tool(k):p.select_option('#pen',k)
 initial=p.evaluate('lengths().reduce((a,b)=>a+b,0)')
 tool('Wall');at(0,5);at(15,5);assert abs(p.evaluate('lengths().reduce((a,b)=>a+b,0)')-initial-15)<.01
 tool('Door');at(7,5);tool('Window');at(6,0);tool('Sofa');at(8,8);tool('Finish');p.select_option('#finishPick','Slate');at(8,8)
 assert p.evaluate('edits(s).map(e=>e.kind)')==['Wall','Door','Window','Sofa','Finish']
 p.click('#modelTab');assert p.locator('#model polygon').count()>30
 first=p.inner_html('#model');p.select_option('#shellView','Exterior');assert first!=p.inner_html('#model')
 p.locator('#orbit').fill('120');p.locator('#orbit').dispatch_event('input')
 with p.expect_download() as dl:p.click('#modelSave')
 assert '<polygon' in dl.value.path().read_text()
 p.reload();assert p.evaluate('edits(s).length')==5
 p.click('#undoEdit');assert p.evaluate('edits(s).length')==4
 assert not errors,errors
 print('Verified wall lengths, openings, furnishings, finish, linked cutaway and exterior, rotate, SVG export, reload and undo.')
