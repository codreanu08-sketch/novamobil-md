"""Run on local demo and intercept checkout. No real orders."""
import os
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width,lang in [(1440,"ro"),(390,"ru"),(320,"ro"),(768,"ru")]:
        page=browser.new_page(viewport={"width":width,"height":880},http_credentials={"username":"preview","password":os.getenv("PREVIEW_PASSWORD","local-only-test")})
        page.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
        page.set_default_timeout(7000)
        loc=page.locator
        requests=[]
        def receive(route):
            requests.append(route.request.post_data_json)
            route.fulfill(status=201,json={"orderNumber":"TEST123","total":4590,"estimatedTotal":None})
        page.route("**/api/checkout",receive)
        page.goto("http://127.0.0.1:3023/"+lang+"/p/5",wait_until="networkidle")
        city="Orhei" if lang=="ro" else "Оргеев"
        loc(".delivery-box input[name=city]").fill(city)
        loc(".delivery-box select").select_option("3")
        for el in loc(".delivery-box input[type=checkbox]").all():el.check()
        page.reload(wait_until="networkidle")
        expect(loc(".delivery-box input[name=city]")).to_have_value(city)
        loc(".buy").click()
        form=loc(".checkout-form")
        expect(form.locator("input[name=city]")).to_have_value(city)
        expect(form.locator("select")).to_have_value("3")
        assert form.locator("input[type=checkbox]:checked").count()==2
        assert loc("aside").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        form.locator("input[name=name]").fill("Test")
        form.locator("input[name=phone]").fill("060000000")
        form.locator("input[required][type=checkbox]").check()
        form.locator("button.green").click()
        expect(loc(".checkout-result")).to_contain_text("TEST123")
        assert len(requests)==1 and requests[0]["city"]==city
        assert requests[0]["delivery"]==dict(floor=3,lift=True,assembly=True,expected=None)
        page.goto("http://127.0.0.1:3023/admin",wait_until="networkidle")
        page.get_by_text("Explorează demo local").click()
        page.get_by_role("tab",name="Livrare și montaj").click()
        page.get_by_text("+ Adaugă localitate").click()
        zone=loc(".zone-row").first
        for i,value in enumerate(["Chișinău","Кишинёв","350","50","80","400"]):
            zone.locator("input").nth(i).fill(value)
        expect(loc(".zone-editor [role=alert]")).to_have_count(0)
        loc(".zone-preview summary").click()
        preview=loc(".zone-preview")
        preview.locator("input[name=city]").fill("Chisinau")
        preview.locator("select").select_option("3")
        preview.locator("input[type=checkbox]").last.check()
        assert "1900" in "".join(preview.locator("strong").inner_text().split())
        preview.locator("input[type=checkbox]").first.check()
        assert "1830" in "".join(preview.locator("strong").inner_text().split())
        preview.locator("input[name=city]").fill("Кишинёв")
        assert "1830" in "".join(preview.locator("strong").inner_text().split())
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        page.get_by_text("+ Adaugă localitate").click()
        zone.locator("input").first.fill("Chisinau")
        expect(loc(".zone-editor [role=alert]")).to_have_count(1)
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        print(width,lang,"OK",flush=True)
        page.close()
