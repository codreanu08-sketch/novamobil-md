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
  import io, openpyxl
  t.get_by_text("Salvează furnizorul").click()
  book=openpyxl.Workbook()
  book.active.append(["stock","extra_mdl","cost_mdl","product_id"])
  book.active.append([4,400,5000,1])
  f=io.BytesIO()
  book.save(f)
  t.get_by_label("Fișier de costuri").set_input_files({"name":"test.xlsx","mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","buffer":f.getvalue()})
  t.get_by_label("Calculează prețurile").check()
  assert "6353" in t.locator("body").inner_text()
  t.get_by_text("Aplică importul").click()
  t.get_by_text("Costuri salvate. Verifică",exact=False).wait_for()
  t.get_by_role("tab",name="CRM · Mesaje").click()
  t.get_by_text("Adaugă solicitare").click()
  t.get_by_label("Nume",exact=True).fill("Client Ștefan")
  t.locator("select[name=stage]").select_option("Ofertă trimisă")
  t.get_by_label("Revino la data").fill("2026-01-01")
  t.get_by_text("Salvează fișa").click()
  assert "1 reveniri" in t.locator("body").inner_text()
  t.get_by_text("Creează ofertă").click()
  assert t.get_by_label("Client",exact=True).input_value()=="Client Ștefan"
  t.get_by_text("Adaugă poziție").click()
  t.locator(".pc-block select").first.select_option("1")
  t.get_by_label("Bucăți").fill("2")
  assert "12706" in ''.join(t.locator('body').inner_text().split()).replace(".","")
  if w==375:t.get_by_label("Limba ofertei").select_option("RU")
  assert t.evaluate("document.body.scrollWidth<=innerWidth"),w
  with t.expect_download() as download:
   t.get_by_text("Descarcă oferta PDF").click()
  download.value.save_as("/tmp/quote"+str(w)+".pdf")
  assert t.request.post(base+"/api/manage/crm").status==401
  assert not errors, errors
  print(w,"OK",flush=True)
  t.close()
