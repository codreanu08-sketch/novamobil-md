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
        page.goto(base+lang+"/blog",wait_until="networkidle")
        page.locator(".nm-journal h2 a").first.click()
        page.wait_for_selector(".nm-journal .nm-story-link")
        assert "noindex" in page.locator('meta[name="robots"]').first.get_attribute("content")
        assert not page.locator('script[type="application/ld+json"]').count()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.locator(".nm-journal .nm-story-link").first.click()
        page.wait_for_url("**/c/*")
        print(width,lang,"OK")
    page.goto(base+"admin")
    page.get_by_text("Explorează demo local",exact=True).click()
    page.get_by_text("SEO",exact=True).first.click()
    expect(page.locator(".nm-seo")).to_have_count(10)
    page.locator(".nm-seo button").first.click()
    expect(page.locator(".nm-seo")).to_have_count(0)
    print("Admin OK")
