"""Local demo only, never submit checkout."""
import os,json
from urllib.parse import quote
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
 for width,lang in [(320,"ru"),(390,"ro"),(768,"ru"),(1440,"ro")]:
  ctx=b.new_context(viewport={"width":width,"height":850},permissions=["clipboard-read","clipboard-write"])
  p=ctx.new_page()
  p.set_default_timeout(5000)
  base="http://127.0.0.1:3023/"+lang
  def url(rows):return base+"#cart="+quote(json.dumps(rows))
  rows=[[1,"160 × 200","Bej|Бежевый",1],[2,"160 × 200","Bej|Бежевый",1]]
  p.goto(url(rows))
  loc=p.locator
  expect(loc("details[open] summary").last).to_be_visible()
  expect(loc(".line")).to_have_count(0)
  loc("aside details button").first.click()
  expect(loc(".line")).to_have_count(2)
  size=loc(".line select").first
  size.select_option(index=1)
  expect(loc(".nm-fit-warning")).to_be_visible()
  size.select_option(index=0)
  expect(loc(".nm-fit-warning")).to_have_count(0)
  loc(".line select").nth(1).select_option(index=1)
  loc(".line button").nth(1).click()
  loc("aside button:has(.lucide-bookmark)").click()
  expect(loc("aside details summary").first).to_be_visible()
  loc("aside button:has(.lucide-link-2)").click()
  p.wait_for_timeout(200)
  link=p.evaluate("navigator.clipboard.readText()")
  assert link.startswith(base+"#cart=")
  assert loc("aside").evaluate("el=>el.scrollWidth<=el.clientWidth")
  if width==390: p.screenshot(path="/tmp/bag.png")
  p.goto(link)
  loc("aside details[open] button").first.click()
  expect(loc(".line")).to_have_count(2)
  assert p.evaluate("JSON.parse(localStorage.nova3).bag[0].n")==4
  loc(".line button").nth(2).click()
  loc("aside details summary").first.click()
  loc("aside details button").first.click()
  expect(loc(".line")).to_have_count(2)
  p.goto(url([[1,"invalid","invalid",1]]))
  expect(loc("aside details[open] p").first).to_be_visible()
  expect(loc(".line")).to_have_count(2)
  print(width,lang,"OK",flush=True)
  ctx.close()
