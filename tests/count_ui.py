import os
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
 for w,lang in [(320,'ru'),(390,'ro'),(1440,'ro'),(768,'ru')]:
  p=b.new_page(viewport={"width":w,"height":900})
  p.set_default_timeout(5000)
  p.goto("http://127.0.0.1:3024/"+lang,wait_until="networkidle")
  p.locator(".filter-toggle").first.click()
  sel=p.locator("#shop-filters select")
  sizes=sel.nth(0)
  colors=sel.nth(2)
  green=colors.locator('option[value^="Verde"]')
  assert green.inner_text().endswith("(1)")
  sizes.select_option(label=next(s for s in sizes.locator("option").all_inner_texts() if s.startswith("160 × 200")))
  assert green.is_disabled() and green.inner_text().endswith("(0)")
  assert sizes.locator("option").nth(1).is_enabled()
  sizes.select_option(index=0)
  assert green.is_enabled()
  p.goto("http://127.0.0.1:3024/"+lang+"/c/1-paturi",wait_until="networkidle")
  p.locator(".nm-filter-switch").click()
  assert p.locator(".feature-filter option").nth(1).inner_text().endswith("(1)")
  print(w,lang,"OK")
  p.close()
