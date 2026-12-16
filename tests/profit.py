"""Run against the local demo server. Never send an order."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, lang in [(1440,"ro"),(390,"ro"),(320,"ro")]:
        page=browser.new_page(viewport={"width":width,"height":850},
            http_credentials={"username":"preview","password":os.getenv("PREVIEW_PASSWORD","local-only-test")})
        page.set_default_timeout(6000)
        page.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
        page.goto("http://127.0.0.1:3023/admin")
        page.get_by_text("Explorează demo local",exact=True).click()
        page.get_by_text("Rapoarte",exact=True).first.click()
        page.get_by_label("Livrări planificate").fill("1")
        expect(page.get_by_text("Ai atins numărul",exact=False)).to_be_visible()
        page.get_by_role("button",name="Marje").first.click()
        page.get_by_label("Reducere suplimentară").fill("10")
        page.get_by_label("Publicitate suplimentară").fill("100")
        expect(page.get_by_text("Prag respectat",exact=False)).to_be_visible()
        page.get_by_label("Publicitate suplimentară").fill("600")
        expect(page.get_by_text("Sub prag. Redu costurile cu 5,15",exact=False)).to_be_visible()
        print(width,page.evaluate("document.documentElement.scrollWidth"),"OK")
        page.close()
