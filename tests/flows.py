import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as a:
 b=a.chromium.launch(headless=True,executable_path=os.getenv("CHROMIUM_PATH"))
 for w in (375,1440,768,390,320):
  t=b.new_page(http_credentials={"username":"preview","password":os.getenv("PREVIEW_PASSWORD","local-only-test")},viewport={'width':w,'height':900})
  t.set_default_timeout(8000)
  t.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
  errors=[]
  t.on('pageerror',lambda x:errors.append(str(x)[:100]))
  base='http://127.0.0.1:3023'
  t.goto(base+"/ro",wait_until="networkidle")
  el=t.locator
  def click(s):el(s).first.click()
  def check():
   assert t.evaluate('document.body.scrollWidth<=innerWidth'),(w,t.url)
   t.evaluate('Promise.all(Array.from(document.images).map(x=>{x.loading="eager";return x.decode()}))')
  check()
  assert el("#nova-studio, .ns-view").count()==0 and "NovaStudio" not in el("body").inner_text()
  assert el(".home-editor-launch, #offers").count()==0
  el(".find input").fill("pat bej 160x200 pana la 9000 lei");el(".suggest button").first.wait_for();assert "Luna" in el(".suggest").inner_text();el(".find input").press("Escape")
  t.screenshot(path=f'/tmp/nova{w}.png',full_page=True)
  click('.peek');assert 'Oliva' in el('aside').inner_text();click('.close')
  click('.filter-toggle')
  el('.filters select').nth(2).select_option(index=1)
  assert el('.cards').first.locator('.card').count()==1
  click('#results button')
  el('.filters select').nth(1).select_option(index=1)
  assert el('.cards').first.locator('.card').count()==4
  click('#results button')
  el('.filters select').nth(0).select_option(index=1)
  assert el('.cards').first.locator('.card').count()==1
  click('#results button')
  el('.filters input').last.fill('2000')
  assert el('.cards').first.locator('.card').count()==1
  click('#results button')
  click('.arrows button:last-child');assert 'Luna' in el('article').inner_text()
  click('nav button');assert el('.mega a').count()==10
  click('.mega a');assert el('.cards').first.locator('.card').count()==1
  click('.card .tools button');click('.card .tools button:last-child')
  for i in [0,1]:
   (el('.action').nth(i) if w>760 else el('.mobileNav button').nth(i+2)).click();assert 'Oliva' in el('aside').inner_text();click('.close')
  el('.find input').fill('nord');click('.suggest button')
  click('.zoom');click('.close');click('.details .flex button:last-child')
  el('.delivery-box input[name=city]').fill('Orhei');assert 'Cost de confirmat' in el('.details').inner_text()
  click('.buy');click('.line button:last-child');assert '19' in el('aside').inner_text()
  el('.checkout-form input[name="name"]').fill('Test Client')
  el('.checkout-form input[name="phone"]').fill('+37360000000')
  el('.checkout-form input[name="city"]').fill('Chisinau')
  el('.checkout-form input[required][type="checkbox"]').first.check()
  click('.checkout-form button.green')
  t.get_by_text("Checkout-ul nu este configurat încă.").wait_for()
  click('.close')
  click('.strip button:last-child');t.wait_for_url("**/ru/p/3-*");el(".back").wait_for();check()
  assert '/ru/p/3' in t.url
  click('.back');t.wait_for_url("**/ru");el(".hero").wait_for();check()
  click('.action:last-child' if w>760 else '.mobileNav button:last-child');assert 'Nord' in el('aside').inner_text();click('.close')
  click('.rooms button');click('.more');assert el('.card').count()>=10
  t.goto(base+'/admin',wait_until='networkidle');t.get_by_text("Explorează demo local").click();assert el('details.admin-record').count()==10 and el('.sale-editor').count()==10
  assert t.request.post(base+'/api/manage',data={}).status==401
  assert not errors,errors
  print(w,'OK',errors,flush=True)
