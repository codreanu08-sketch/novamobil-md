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
  t.get_by_role("tab",name="Furnizori și marje").click()
  t.locator('input[name=name]').fill("Test")
  t.get_by_text("Salvează furnizorul").click()
  t.get_by_label("Produs",exact=True).select_option("1")
  t.locator('input[name=purchase]').fill("5500")
  t.locator('input[name=extras]').fill("400")
  t.get_by_text("Salvează costul").click()
  body=lambda: ''.join(t.locator('body').inner_text().split()).replace(',', '.')
  assert all(x in body() for x in ('2.590','30.5%','43.9%')),body()[-800:]
  def upload(rows):
   t.get_by_label("Fișier de costuri").set_input_files({"name":"test.csv","mimeType":"text/csv","buffer":b"product_id,cost_mdl,extra_mdl\n"+rows})
  upload(b"1,5000,400\n1,1200,0\n")
  t.get_by_text("Import blocat",exact=False).wait_for()
  assert not t.get_by_text("Aplică importul").count()
  upload(b"1,5000,400\n")
  t.get_by_text("Aplică importul").click()
  assert '3.090' in body(),body()[-600:]
  assert t.evaluate("document.body.scrollWidth<=innerWidth"),w
  for method in ('GET','POST'):
   assert t.request.fetch(base+'/api/manage/procurement',method=method).status==401
  assert not errors,errors
  print(w,"OK")
  t.close()
