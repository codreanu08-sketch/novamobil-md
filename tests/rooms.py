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
        assert page.locator(".legal .analytics-settings").evaluate("el=>getComputedStyle(el).color!==getComputedStyle(el).backgroundColor")
        assert page.locator(".campaign-tabs button").first.evaluate("el=>getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'")
        loc(".campaign-tabs button").nth(1).click()
        expect(loc(".hero-name")).to_contain_text("Luna")
        total=loc(".set-buy strong")
        buy=loc(".set-buy button")
        size=loc(".set-variants select").first
        assert "11980" in "".join(total.inner_text().split())
        size.select_option("1")
        expect(buy).to_be_disabled()
        size.select_option("0")
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        loc(".room-shop").screenshot(path=f"/tmp/set{width}.png")
        buy.click()
        expect(loc(".line")).to_have_count(2)
        loc(".close").click()
        loc(".room-tabs button").nth(1).click()
        chairs=loc(".set-variants select").last
        chairs.select_option("6")
        assert "15690" in "".join(total.inner_text().split())
        buy.click()
        expect(loc(".line")).to_have_count(4)
        loc(".close").click()
        expect(buy).to_be_disabled()
        chairs.select_option("4")
        expect(buy).to_be_enabled()
        loc(".room-tabs button").last.click()
        assert "18480" in "".join(total.inner_text().split())
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        print(width,lang,"OK",flush=True)
        page.close()
