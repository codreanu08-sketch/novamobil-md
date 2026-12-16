"""Read-only local catalog flow."""
import os
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
 for w in [390,320,1440,360,430,768,1024,1366,1920]:
  for lang in ('ro','ru'):
   p=b.new_page(viewport={'width':w,'height':845},http_credentials={'username':'preview','password':'local-only-test'})
   p.set_default_timeout(4000)
   p.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   base='http://127.0.0.1:3023'
   p.goto(base+'/'+lang,wait_until='networkidle')
   loc=p.locator
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if w<761:assert loc('.head').bounding_box()['height']<85
   loc('.room-tabs button').nth(1).click()
   loc('.set-variants select').last.select_option('6')
   assert '11100' in ''.join(loc('.nm-pack').inner_text().split())
   assert '7' in loc('.nm-pack b').inner_text()
   url=loc('a[href*="/c/1-"]').first.get_attribute('href')
   p.goto(base+url,wait_until='networkidle')
   if w in (390,320,1440):p.screenshot(path=f'/tmp/cat{w}{lang}.jpg')
   expect(loc('.nm-category h1')).to_be_visible()
   loc(".nm-filter-switch").click()
   sel=loc('#shop-filters select').first
   sel.select_option(index=1)
   loc('.nm-applied button').first.click()
   expect(sel).to_have_value('')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   loc('.nm-more-size').first.click()
   expect(loc('.quick').first).to_be_visible()
   assert not errors,errors
   print(w,lang,'OK',flush=True)
   p.close()
