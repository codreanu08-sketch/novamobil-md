"""Run against the local demo server. Never send an order."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, lang in [(1440,"ro"),(320,"ru"),(768,"ru"),(390,"ro"),(360,"ro"),(430,"ru"),(1024,"ru"),(1366,"ro"),(1920,"ro")]:
        page=browser.new_page(viewport={"width":width,"height":850},
            )
        page.set_default_timeout(6000)
        page.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
        page.goto("http://127.0.0.1:3023/"+lang,wait_until="networkidle")
        cards=page.locator(".cards .card")
        expect(cards.first.locator(".nm-highlights dt")).to_have_count(2)
        expect(page.locator(".salvie-featured-info")).to_have_count(2)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if width in (320,1440):
            page.locator(".salvie-featured").screenshot(path=f"/tmp/featured{width}.png")
            cards.first.screenshot(path=f"/tmp/card{width}.png")
        page.locator(".salvie-featured-info a").first.click()
        expect(page.locator(".specifications dt")).to_have_count(8)
        print(width,lang,"OK",flush=True)
        page.close()
    page=browser.new_page(http_credentials={"username":"preview","password":"local-only-test"})
    page.goto("http://127.0.0.1:3023/admin")
    page.get_by_text("Explorează demo local",exact=True).click()
    page.get_by_text("Produse",exact=True).first.click()
    editor=page.locator(".feature-editor").first
    editor.locator("summary").click(timeout=5000)
    select=editor.locator("select")
    select.select_option(index=1)
    select.select_option(index=1)
    editor.get_by_text("Afișează prima").first.click()
    expect(editor.locator(".feature-pair")).to_have_count(2)
    print("admin OK")
