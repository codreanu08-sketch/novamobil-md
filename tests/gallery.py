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
        base="http://127.0.0.1:3023/"
        loc=page.locator
        page.goto(base+lang+"/p/5",wait_until="networkidle")
        from urllib.parse import unquote
        assert loc('.details a[href^="tel:"]').get_attribute("href")=="tel:+37368688484"
        assert loc('.details a[href^="viber:"]').get_attribute("href")=="viber://chat?number=%2B37368688484"
        wa=unquote(loc('.details a[href^="https://wa.me"]').get_attribute("href"))
        assert wa.startswith("https://wa.me/37368688484?text=") and "Arco" in wa
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        page.screenshot(path=f'/tmp/gallery{width}.png')
        loc(".media-arrow.next").click()
        expect(loc(".zoom img")).to_have_attribute("src","/d5.webp")
        loc(".zoom").click()
        page.keyboard.press("ArrowLeft")
        expect(loc(".full-photo img")).to_have_attribute("src","/5.webp")
        loc(".full-photo").click()
        expect(loc(".full-photo")).to_have_attribute("aria-pressed","true")
        page.keyboard.press("Escape")
        loc(".call-link").click()
        expect(loc("aside .shop-channels a")).to_have_count(3)
        page.keyboard.press("Escape")
        page.goto(base+lang,wait_until="networkidle")
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        expect(loc(".shop-footer .shop-channels a")).to_have_count(3)
        print(width,lang,"OK",flush=True)
        page.close()
