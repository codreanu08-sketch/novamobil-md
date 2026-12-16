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
        amount=loc(".room-limit input")
        buy=loc(".set-buy button")
        amount.fill("0")
        expect(buy).to_be_disabled()
        amount.fill("11 980")
        expect(buy).to_be_enabled()
        loc(".set-variants select").first.select_option("1")
        expect(buy).to_be_disabled()
        loc(".room-limit button").nth(1).click()
        loc(".room-tabs button").nth(1).click()
        chairs=loc(".set-variants select").last
        chairs.select_option("6")
        expect(buy).to_be_disabled()
        loc(".room-balance button").first.click()
        expect(chairs).to_have_value("5")
        assert "1160" in "".join(loc(".room-balance b").inner_text().split())
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        buy.click()
        expect(loc(".line")).to_have_count(2)
        loc(".close").click()
        amount.fill("30000")
        expect(loc(".room-balance button")).to_have_count(0)
        loc(".room-limit button").last.click()
        expect(amount).to_have_value("")
        print(width,lang,"OK",flush=True)
        page.close()
