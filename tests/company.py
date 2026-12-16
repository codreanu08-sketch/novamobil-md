"""Check bilingual company routes on a local PUBLIC_DEMO server."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    base = "http://127.0.0.1:3023"
    for width in (320, 390, 1440):
        page = browser.new_page(viewport={"width":width,"height":850})
        page.set_default_timeout(4000)
        for ro, ru in [("despre-noi","o-nas"),("devino-furnizor","postavshchikam"),("contacte","kontakty")]:
            page.goto(base+"/ro/"+ro)
            for lang, slug in [("ro",ro), ("ru",ru)]:
                expect(page).to_have_url(base+"/"+lang+"/"+slug)
                expect(page.locator(".nm-company h1")).to_be_visible()
                expect(page.locator(".nm-note")).to_be_visible()
                expect(page.locator('.shop-footer a[href="/'+lang+'/'+slug+'"]').first).to_be_visible()
                assert page.evaluate("document.body.scrollWidth<=innerWidth"),(width,slug)
                if ro!="despre-noi":
                    expect(page.locator(".nm-company .shop-channels a")).to_have_count(3)
                if lang=="ro":
                    page.locator('.strip button[aria-label="Русский"]').click()
            print(width,ro,ru,"OK",flush=True)
        page.close()
