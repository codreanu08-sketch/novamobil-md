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
  t.get_by_role("tab",name="Rapoarte",exact=True).click()
  area=t.locator(".nm-reports")
  def click(name):
   area.get_by_role("button",name=name,exact=True).click()
  area.locator("input[name=sales]").fill("10000")
  area.locator("input[name=margin]").fill("35")
  click("Salvează obiectivul")
  area.get_by_text("84.9%",exact=False).wait_for()
  click("Profit estimat")
  assert area.locator(".nm-bars button").count()==12
  area.locator(".nm-bars button").first.click()
  assert t.evaluate("document.body.scrollWidth<=innerWidth")
  click("Marje · 1")
  assert "Pat Luna" in area.inner_text()
  click("Produse")
  assert "Pat Luna" in area.inner_text()
  click("Furnizori")
  assert "100%" in area.inner_text()
  click("Istoric prețuri")
  for method in ("GET","POST"):
   assert t.request.fetch(base+"/api/manage/reports",method=method).status==401
  assert not errors,errors
  print(w,"OK",flush=True)
  t.close()
