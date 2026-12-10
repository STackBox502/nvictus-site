import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto('http://localhost:3187')
 for where in ['refs','sheets','estimate','quotes','drawing','site']:
  p.click('[data-page='+where+']');p.click('#global3');assert p.locator('#model').is_visible()
 p.click('[data-page=site]');p.click('#sampleLot');p.select_option('#yardTool','Tree')
 def sitepoint(x,y):
  pt=p.evaluate('''([x,y])=>{const k=yardScale(),p=new DOMPoint(75+x*k,327-y*k).matrixTransform($('siteSvg').getScreenCTM());return [p.x,p.y]}''',[x,y]);p.mouse.click(*pt)
 sitepoint(8,75);p.select_option('#yardTool','Patio');sitepoint(30,80);p.select_option('#yardTool','Place house');sitepoint(32,45);assert p.input_value('#lot_x')=='14'
 p.click('#global3');assert p.locator('#siteCamera').is_visible();svg=p.inner_html('#siteSvg')
 box=p.locator('#siteSvg').bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2;p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+90,y+15,steps=4);p.mouse.up();assert svg!=p.inner_html('#siteSvg')
 svg=p.inner_html('#siteSvg');p.fill('#rise','8');p.click('#gradeApply');assert svg!=p.inner_html('#siteSvg')
 p.fill('#lot_w','40');p.click('#parcel button');assert 'crosses' in p.inner_text('#fit');assert p.locator('#siteImage').is_visible()
 for id,t in [('siteImage','polygon'),('siteCad','SETBACKS')]:
  with p.expect_download() as dl:p.click('#'+id)
  assert t in dl.value.path().read_text()
 p.reload();p.click('#global3');assert '8 ft' in p.inner_text('#fit');assert p.evaluate('yardItems().length')==2
 p.click('#siteMode');assert p.locator('#siteToolBar').is_visible();p.click('#dropYard');assert p.evaluate('yardItems().length')==1
 assert not errors,errors
 print('PASS all-tab 3D access, two exterior objects, click placement, orbit/tilt, slope, parcel resize while in 3D, setbacks, CAD and view export, reload and undo')
