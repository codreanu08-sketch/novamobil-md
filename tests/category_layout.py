"""Check layout with mixed intrinsic sizes in the default bilingual catalog."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(http_credentials={"username": "preview", "password": os.getenv("PREVIEW_PASSWORD","local-only-test")})
    page.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
    page.set_default_timeout(6000)
    for lang in ("ro", "ru"):
        page.goto("http://127.0.0.1:3023/"+lang, wait_until="networkidle")
        rail = page.locator("#popular-rail")
        images = rail.locator("img")
        assert images.count() == 10
        images.nth(1).evaluate("""img=>{img.width=1600;img.height=750;img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="750"/>');return img.decode()}""")
        for w in (1350,1440,1280,1190,1024,768,430,390,375,320):
            page.set_viewport_size({"width":w,"height":900})
            page.evaluate("()=>document.fonts.ready")
            boxes=images.evaluate_all("els=>els.map(i=>[i.offsetWidth,i.offsetHeight,i.offsetTop])")
            assert len(set(b for _,_,b in boxes))==1,(w,boxes)
            assert max(abs(x-boxes[0][0])+abs(y-x) for x,y,_ in boxes)<=2,(w,boxes)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(lang,w)
            if w>=1280:
                assert rail.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        page.set_viewport_size({"width":1024,"height":900})
        page.locator(".rail-controls button").last.click()
        page.wait_for_function("document.querySelector('#popular-rail').scrollLeft>10")
        page.locator(".advice button").click()
        page.locator(".contact-form").wait_for()
        page.keyboard.press("Escape")
        print(lang, "10 widths, equal images, scrolling and contact OK",flush=True)
    browser.close()
