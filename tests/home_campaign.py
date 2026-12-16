"""Run against the local demo server. Never send an order."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, lang in [(1440,"ro"),(320,"ru"),(768,"ru"),(390,"ro"),(360,"ro"),(430,"ru"),(1024,"ru"),(1366,"ro"),(1920,"ro")]:
        page=browser.new_page(viewport={"width":width,"height":850},
            http_credentials={"username":"preview","password":os.getenv("PREVIEW_PASSWORD","local-only-test")})
        page.set_default_timeout(6000)
        page.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
        page.goto("http://127.0.0.1:3023/"+lang,wait_until="networkidle")
        banner=page.locator("section[aria-label*=NovaMobil]").first
        tabs=banner.locator("button[aria-pressed]")
        expect(tabs).to_have_count(5)
        heights=[]
        for i,cat in enumerate([0,1,5,3,3]):
            tabs.nth(i).click()
            photo=banner.locator("img")
            photo.evaluate("img=>img.decode()")
            heights.append(banner.bounding_box()["height"])
            assert "/"+lang+"/c/"+str(cat)+"-" in banner.locator("a").get_attribute("href")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if (width,i) in [(1440,0),(320,2),(768,4),(390,0)]:
                banner.screenshot(path=f"/tmp/hero{width}.png",animations="disabled")
        if width>=1024: assert max(heights)-min(heights)<1
        banner.locator("button").last.click()
        expect(tabs.first).to_have_attribute("aria-pressed","true")
        print(width,"OK",flush=True)
        page.close()
