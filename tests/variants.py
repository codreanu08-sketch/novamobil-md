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
        card=loc(".card").first
        card.locator(".dots button").last.click()
        expect(loc(".quick .variant").first.locator("button").last).to_have_attribute("aria-pressed","true")
        loc(".quick .variant").last.locator("button").last.click()
        loc(".quick .green").click()
        expect(loc(".line small")).to_contain_text("260")
        expect(loc(".line small")).to_contain_text("Bej" if lang=="ro" else "Бежевый")
        loc(".close").click()
        card.locator(".green").click()
        for i in range(2):
            loc(".quick .variant").nth(i).locator("button").last.click()
        loc(".quick > button").last.click()
        page.wait_for_url("**/p/0-*?size=1&color=1")
        expect(loc(".details .variant button:last-child[aria-pressed=true]")).to_have_count(2)
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        loc(".delivery-box input[name=city]").fill("Orhei")
        expect(loc(".delivery-box strong")).to_contain_text("telefonic" if lang=="ro" else "телефону")
        loc(".details .variant").first.locator("button").first.click()
        page.wait_for_url("**/p/0-*?size=1&color=0")
        page.reload(wait_until="networkidle")
        expect(loc(".details .variant").last.locator("button").last).to_have_attribute("aria-pressed","true")
        loc(".details .variant").first.locator("button").last.click()
        page.wait_for_url("**/p/0-*?size=1&color=1")
        page.screenshot(path=f"/tmp/product-{width}.png")
        loc(".zoom").click()
        loc(".full-photo").click()
        expect(loc(".full-photo")).to_have_attribute("aria-pressed","true")
        loc(".close").click()
        loc(".strip button").last.click()
        expect(loc(".details .variant button:last-child[aria-pressed=true]")).to_have_count(2)
        loc(".buy").click()
        expect(loc(".line")).to_have_count(1)
        expect(loc(".line span")).to_have_text("2")
        for _ in range(8):
            loc(".line button").last.click()
        expect(loc(".line button").last).to_be_disabled()
        expect(loc(".line span")).to_have_text("10")
        print(width, lang, "variant, delivery, zoom, language, cart OK",flush=True)
        page.close()
    browser.close()
