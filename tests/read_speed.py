"""Run with PUBLIC_DEMO=true on localhost:3034."""
from playwright.sync_api import sync_playwright,expect
import os
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for lang in ('ro','ru'):
        p=browser.new_page(viewport={'width':390,'height':845})
        p.set_default_timeout(4000)
        p.goto('http://127.0.0.1:3034/'+lang+'?viteza=1',wait_until='networkidle')
        panel=p.locator("aside").filter(has_text="TTFB")
        expect(panel).to_contain_text('LCP')
        print(panel.inner_text()[:88])
        panel.locator('button').click()
        expect(panel).not_to_be_visible()
        p.goto('http://127.0.0.1:3034/'+lang,wait_until='networkidle')
        expect(panel).to_have_count(0)
        p.close()
