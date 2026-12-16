import os
from playwright.sync_api import sync_playwright
with sync_playwright() as a:
 b=a.chromium.launch(headless=True,executable_path=os.getenv("CHROMIUM_PATH"))
 for w in (375,1440):
  t=b.new_page(http_credentials={"username":"preview","password":os.getenv("PREVIEW_PASSWORD","local-only-test")},viewport={'width':w,'height':900})
  t.set_default_timeout(8000)
  t.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
  errors=[]
  t.on('pageerror',lambda x:errors.append(str(x)[:100]))
  base='http://127.0.0.1:3023'
  t.goto(base+"/admin",wait_until="networkidle")
  t.get_by_text("Explorează demo local").click()
  t.get_by_role("tab",name="Operațiuni").click()
  l=t.locator
  click=lambda name:t.get_by_text(name,exact=True).first.click()
  click("Deschide fișa")
  click("Preia produsul")
  t.get_by_label("Cost transport").fill("400")
  t.get_by_label("Costuri verificate").select_option("1")
  t.get_by_label("Data programării").fill("2030-12-23")
  t.get_by_label("Echipă").fill("Nord")
  l('input[name=amount]').fill("1000")
  assert t.evaluate("document.body.scrollWidth<=innerWidth"),w
  click("Salvează operațiunile")
  t.get_by_text("Fișă salvată.").wait_for()
  body=lambda: ''.join(l('.ops').inner_text().split()).replace('.','').replace(',','')
  assert "2590MDL" in body() and "7490MDL" in body(),body()
  click("Calendar")
  assert "Nord" in body() and "2030-12-23" in body()
  click("Avansuri și solduri")
  click("Deschide fișa")
  l('input[name=amount]').fill("8000")
  click("Salvează operațiunile")
  t.get_by_text("Data sau suma",exact=False).wait_for()
  l('input[name=amount]').fill("200")
  l('select[name=kind]').select_option("Restituire")
  click("Salvează operațiunile")
  assert "7690MDL" in body(),body()
  for method in ("GET","POST"):
   assert t.request.fetch(base+"/api/manage/operations",method=method).status==401
  assert not errors, errors
  print(w,"OK",flush=True)
  t.close()
