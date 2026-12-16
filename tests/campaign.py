from playwright.sync_api import sync_playwright,expect
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
 for w in [375,1440]:
  p=b.new_page(viewport={"width":w,"height":850},http_credentials={"username":"preview","password":"local-only-test"})
  p.set_default_timeout(4500)
  p.goto('http://127.0.0.1:3023/admin',wait_until="networkidle")
  p.get_by_text("Explorează demo local").click()
  p.get_by_role("tab",name="Reduceri",exact=True).click()
  expect(p.get_by_text("Generator de campanii")).to_have_count(1)
  p.get_by_label("Categorie promoție").select_option("1")
  p.get_by_text("Selectează toate (1)").click()
  p.get_by_text("Texte promoționale",exact=False).click()
  assert "Pat Luna" in p.get_by_label("Text RO").input_value()
  assert "Кровать Luna" in p.get_by_label("Text RU").input_value()
  assert p.evaluate('document.body.scrollWidth<=innerWidth'),w
  p.get_by_text("Adaugă în schiță (1)").click()
  expect(p.locator("details.admin-record")).to_have_count(1)
  p.get_by_text("Anulează ultimul lot din schiță").click()
  expect(p.locator("details.admin-record")).to_have_count(0)
  p.get_by_label("Marjă minimă").fill("95")
  expect(p.get_by_text("0 eligibile",exact=False)).to_be_visible()
  print(w,"OK",flush=True)
  p.close()
