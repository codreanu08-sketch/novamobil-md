"""Local demo only. Never follow an external contact link."""
from playwright.sync_api import sync_playwright,expect
from urllib.parse import unquote
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
 for width in (390,1440,320,360,430,768,1024,1366,1920):
  for lang in ('ro','ru'):
   p=b.new_page(viewport={'width':width,'height':845},http_credentials={'username':'preview','password':'local-only-test'})
   p.set_default_timeout(4500)
   p.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.goto('http://127.0.0.1:3023/'+lang+'/p/1-pat-luna',wait_until='networkidle')
   loc=p.locator
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   if width in (390,1440,320):p.screenshot(path=f'/tmp/detail{width}{lang}.jpg')
   loc('[data-contents] summary').click()
   expect(loc('[data-contents]')).to_contain_text('Somieră' if lang=='ro' else 'Основание')
   loc('[data-contents] summary').click()
   loc('.nm-measure:not([data-contents]) summary').click()
   diagram=loc('.nm-measure figure svg')
   expect(diagram).to_contain_text('160')
   loc('.product .variant').first.locator('button').last.click()
   expect(loc('.nm-facts')).to_contain_text('Ivoriu' if lang=='ro' else 'Слоновая кость')
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   expect(loc('.nm-measure:not([data-contents]) p')).to_be_visible()
   loc('.kit-select').select_option(index=1)
   url=unquote(loc('.product a[href*="wa.me"]').get_attribute('href'))
   assert '11980' in ''.join(url.split()) and '#2' in url,url
   loc('.product .variant').last.locator('button').last.click()
   expect(diagram).to_contain_text('180')
   expect(loc('.nm-facts')).to_contain_text('180')
   expect(loc('.kit-select')).to_have_count(0)
   loc('.nm-jump button').first.click()
   expect(loc('.product .delivery-box input').first).to_be_focused()
   loc('.nm-jump button').last.click()
   expect(loc('.specifications')).to_be_focused()
   loc('input[type=search]').first.fill('zzunknown')
   loc('.nm-empty-find button').click()
   expect(loc('.overlay').first).to_be_visible()
   assert not errors,errors
   print(width,lang,'OK',flush=True)
   p.close()
