import os
from playwright.sync_api import sync_playwright
with sync_playwright() as a:
 b=a.chromium.launch(headless=True,executable_path=os.getenv("CHROMIUM_PATH"))
 for w in (320,1440,768,390):
  t=b.new_page(http_credentials={"username":"preview","password":os.getenv("PREVIEW_PASSWORD","local-only-test")},viewport={'width':w,'height':900})
  t.set_default_timeout(8000)
  t.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
  errors=[]
  t.on('pageerror',lambda x:errors.append(str(x)[:100]))
  base='http://127.0.0.1:3023'
  for lang in ("ro","ru"):
   t.goto(base+"/"+lang,wait_until="networkidle")
   picker=t.locator(".budget-picker")
   picker.locator("select").select_option("1")
   inp=picker.locator("input")
   inp.fill("8 489")
   assert picker.locator(".green").is_disabled()
   picker.locator('[role=status] button').click()
   assert inp.input_value()==""
   inp.fill("8490")
   assert "(1)" in picker.locator(".green").inner_text()
   assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
   picker.locator(".green").click()
   cards=t.locator(".cards").first.locator(".card")
   assert cards.count()==1 and "Luna" in cards.first.inner_text()
   t.locator("#results button").click()
   assert inp.input_value()==""
   t.locator("a:has(img[src*=campaign])").first.click()
   t.wait_for_url("**/c/*")
   assert not errors,errors
   print(w,lang,"OK",flush=True)
  t.close()
