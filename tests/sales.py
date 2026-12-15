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
        requests=[]
        def receive(route):
            requests.append(route.request.post_data_json)
            route.fulfill(status=201,json={"ok":True})
        page.route("**/api/contact",receive)
        page.goto(base+lang+"/p/5",wait_until="networkidle")
        expect(loc(".sale-info")).to_contain_text("Mira")
        loc(".details .variant").last.locator("button").last.click()
        loc(".call-request summary").click()
        loc(".call-request [name=phone]").fill("060000000")
        loc(".call-request [name=consent]").check()
        loc(".call-request button").click()
        expect(loc(".call-request form")).to_have_count(0)
        assert len(requests)==1 and requests[0]["productId"]==5 and '120' in requests[0]["message"]
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        loc(".sales").screenshot(path="/tmp/sales%d.png"%width)
        loc(".buy").click()
        expect(loc("aside .sale-item")).to_have_count(1)
        loc("aside .sale-fields select").nth(1).select_option("1")
        loc("aside .sale-count").select_option("4")
        assert "7400" in "".join(loc("aside .sale-action").inner_text().split())
        loc("aside .sale-action").click()
        expect(loc(".line")).to_have_count(2)
        expect(loc(".line small").last).to_contain_text("Ivoriu" if lang=="ro" else "Слоновая кость")
        expect(loc("aside .sales")).to_have_count(0)
        assert "11990" in "".join(loc("aside").inner_text().split())
        page.goto(base+"admin",wait_until="networkidle")
        page.get_by_text("Explorează demo local").click()
        loc(".sale-editor summary").first.click()
        ed=loc(".sale-editor").first
        ed.locator("select").first.select_option("manual")
        ed.locator("select").last.select_option("7")
        expect(ed.locator("button")).to_contain_text("Linea")
        ed.locator("select").first.select_option("off")
        expect(ed.locator("button")).to_have_count(0)
        print(width,lang,"OK",flush=True)
        page.close()
