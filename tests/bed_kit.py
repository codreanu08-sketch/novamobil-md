"""Local demo checks. Intercept quote submissions so no contact is created."""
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
        def quote(route):
            requests.append(route.request.post_data_json)
            route.fulfill(status=201,json={"ok":True})
        page.route("**/api/contact",quote)
        page.goto("http://127.0.0.1:3023/"+lang+"/p/1",wait_until="networkidle")
        expect(loc(".kit-select")).to_have_value("")
        loc(".kit-select").select_option("2")
        loc(".kit-color").select_option("1")
        page.wait_for_url("**/*shade=1*")
        page.reload(wait_until="networkidle")
        expect(loc(".kit-color")).to_have_value("1")
        assert "11980" in "".join(loc(".kit-total strong").inner_text().split())
        loc(".delivery-box input[name=city]").fill("Orhei")
        assert "11980" in "".join(loc(".delivery-costs").inner_text().split())
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        loc(".bed-kit").scroll_into_view_if_needed()
        page.screenshot(path=f"/tmp/kit-{width}.png")
        loc(".kit-quote").click()
        expect(loc(".quote-summary")).to_contain_text("Nori")
        for k,v in {"name":"Test Demo","phone":"+37360000000","budget":"12000","locality":"Orhei"}.items():
            loc('.contact-form [name="'+k+'"]').fill(v)
        loc(".contact-form [name=consent]").check()
        loc(".contact-form button.green").click()
        expect(loc(".contact-form [role=status]")).to_contain_text("Mulțumim" if lang=="ro" else "Спасибо")
        assert len(requests)==1 and all(x in requests[0]["message"] for x in ["Luna","Nori","Orhei","12000","160"])
        loc(".close").click()
        loc(".strip button").last.click()
        expect(loc(".kit-color")).to_have_value("1")
        loc(".buy").click()
        expect(loc(".line")).to_have_count(2)
        expect(loc(".line small").last).to_contain_text("160")
        expect(loc(".line small").last).to_contain_text("Ivoriu" if lang=="ru" else "Слоновая кость")
        loc(".close").click()
        loc(".details .variant").last.locator("button").last.click()
        expect(loc(".kit-select")).to_have_count(0)
        expect(loc(".kit-total")).to_have_count(0)
        loc(".kit-quote").click()
        expect(loc(".quote-summary")).to_contain_text("180")
        expect(loc(".quote-summary")).not_to_contain_text("Nori")
        page.close()
        print(width,lang,"OK",flush=True)
    browser.close()
