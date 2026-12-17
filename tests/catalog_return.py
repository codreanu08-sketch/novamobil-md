import os
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
 for w,lang in [(320,'ru'),(390,'ro'),(1440,'ro'),(768,'ru')]:
  p=b.new_page(viewport={"width":w,"height":900})
  p.set_default_timeout(5000)
  p.goto("http://127.0.0.1:3023/"+lang+"/c/1-paturi",wait_until="networkidle")
  loc=p.locator
  loc(".nm-order select").select_option("relevance")
  loc(".nm-filter-switch").click()
  sel=loc('#shop-filters select').first
  sel.select_option(index=1)
  value=sel.input_value()
  loc(".feature-filter").first.select_option(index=1)
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  loc(".nm-category").screenshot(path=f"/tmp/gallery{w}.png")
  loc(".card .name").first.click()
  loc(".nm-return").click()
  expect(loc(".nm-order select")).to_have_value("relevance")
  expect(sel).to_have_value(value)
  assert loc(".feature-filter").first.input_value()
  print(w,lang,"OK",flush=True)
  p.close()
