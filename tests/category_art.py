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
        rail=page.locator("#popular-rail")
        images=rail.locator("img")
        expect(images).to_have_count(10)
        images.evaluate_all("imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()}))")
        sizes=images.evaluate_all("imgs=>imgs.map(i=>[i.offsetWidth,i.offsetHeight,i.naturalWidth,i.naturalHeight,i.src])")
        assert max(s[0] for s in sizes)-min(s[0] for s in sizes)<=1
        assert all(abs(w-h)<=1 and n==m==384 and "/brand/categories/" in url for w,h,n,m,url in sizes)
        assert len({s[-1] for s in sizes})==10
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        rail.scroll_into_view_if_needed()
        if width==1440:rail.screenshot(path="/tmp/category-preview.png")
        rail.locator("a").last.click()
        page.wait_for_url("**/"+lang+"/c/*")
        print(width,lang,"OK",flush=True)
        page.close()
