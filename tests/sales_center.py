import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH","/usr/bin/chromium"))
    for width in (390,1440):
        page=browser.new_page(viewport={"width":width,"height":850},http_credentials={"username":"preview","password":"local-only-test"})
        page.set_default_timeout(4500)
        page.goto("http://127.0.0.1:3023/admin")
        click=lambda s:page.get_by_text(s,exact=True).first.click()
        click("Explorează demo local")
        click("Sales Center · CRM")
        click("Adaugă solicitare")
        for k,v in dict(name="Test",value_mdl="10000",cost="7500",extra="500",benchmark="10500",channel="Google",action="Confirmă stoc").items():
            page.locator(f'[name="{k}"]').fill(v)
        expect(page.locator("form")).to_contain_text("20.0%")
        click("Salvează fișa")
        expect(page.locator("article")).to_contain_text("Confirmă stoc")
        page.locator('[aria-label="Filtru CRM"]').select_option("missing")
        click("Editează fișa")
        page.locator('[name="stage"]').select_option("Câștigat")
        click("Salvează fișa")
        page.locator("details summary").last.click()
        expect(page.locator("details").last).to_contain_text("1 câștigate")
        print(width,"OK")
