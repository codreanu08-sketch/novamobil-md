"""Run against the local demo server. Never send an order."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, lang in [(1440,"ro"),(390,"ru"),(320,"ro"),(768,"ru")]:
        page=browser.new_page(viewport={"width":width,"height":850},
            http_credentials={"username":"preview","password":os.getenv("PREVIEW_PASSWORD","local-only-test")})
        page.set_default_timeout(6000)
        page.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
        page.goto("http://127.0.0.1:3023/"+lang,wait_until="networkidle")
        loc=page.locator
        def compare():
            (loc(".action").nth(1) if width>760 else loc(".mobileNav button").nth(3)).click()
        loc(".card .tools button:last-child").first.click()
        compare()
        search=loc(".compare-controls input[type=search]")
        search.fill("Luna")
        loc(".compare-results button").first.click()
        expect(loc(".compare-open")).to_have_count(2)
        assert "+3500" in "".join(loc(".compare-price").inner_text().split())
        assert loc(".compare-scroll").evaluate("el=>el.scrollWidth<=el.clientWidth+2")
        page.screenshot(path=f"/tmp/compare{width}.png")
        same=loc(".compare-scroll [data-different=false]")
        assert same.count()>0
        loc(".compare-controls input[type=checkbox]").check()
        expect(same).to_have_count(0)
        loc(".compare-actions button:first-child").first.click()
        page.context.grant_permissions(["clipboard-read","clipboard-write"])
        loc(".compare-controls button").click()
        expect(loc(".compare-body [role=status]")).to_be_visible()
        assert page.evaluate("navigator.clipboard.readText()").endswith("/"+lang+"?compare=1,0")
        page.goto("http://127.0.0.1:3023/"+lang+"?compare=5,6,5,999999",wait_until="networkidle")
        expect(loc(".compare-open")).to_have_count(2)
        expect(loc(".compare-open").first).to_contain_text("Arco")
        loc(".compare-shared button").click()
        expect(loc(".compare-open").first).to_contain_text("Luna")
        expect(loc(".compare-actions button:first-child").first).to_have_attribute("aria-pressed","true")
        search.fill("Nord")
        loc(".compare-results button").first.click()
        expect(loc(".compare-open")).to_have_count(3)
        assert loc(".compare-panel").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        loc(".compare-actions button:last-child").first.click()
        expect(loc(".compare-open")).to_have_count(2)
        loc(".compare-scroll .green").first.click()
        expect(loc(".quick")).to_contain_text("Luna")
        print(width,lang,"OK",flush=True)
        page.close()
