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
        loc(".service-strip button").filter(has_text="NovaStudio").click()
        loc(".nova-studio").scroll_into_view_if_needed()
        page.evaluate("Promise.all(Array.from(document.querySelectorAll('.nova-studio img'),i=>i.decode()))")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        loc(".nova-studio").screenshot(path=f"/tmp/nstudio{width}.png")
        if width==1440:
            from hashlib import sha256
            results=set()
            for m in range(5):
                loc(".ns-models button").nth(m).click()
                for c in range(8):
                    loc(".ns-colors button").nth(c).click()
                    results.add(sha256(loc(".ns-view").screenshot()).hexdigest())
            assert len(results)==40,len(results)
        loc(".ns-models button").nth(3).click()
        loc(".ns-colors button").nth(2).click()
        assert loc(".ns-models span").first.bounding_box()["width"]>=42
        loc(".ns-tools button").first.click()
        loc(".ns-panel .green").click()
        expect(loc(".quote-summary")).to_contain_text("Nido")
        expect(loc(".quote-summary")).to_contain_text("?studio=3-2#nova-studio")
        loc(".close").click()
        page.goto("http://127.0.0.1:3023/"+lang+"?studio=3-2#nova-studio",wait_until="networkidle")
        expect(loc(".ns-models button").nth(3)).to_have_attribute("aria-pressed","true")
        expect(loc(".ns-colors button").nth(2)).to_have_attribute("aria-pressed","true")
        expect(loc(".ns-tools button").first).to_have_attribute("aria-pressed","true")
        assert loc(".ns-models span").first.bounding_box()["width"]>=42
        loc(".ns-tools button").first.click()
        expect(loc(".ns-panel details")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print(width,lang,"OK",flush=True)
        page.close()
