"""Render two sample sofas locally without editing the catalog."""
import os, subprocess
from playwright.sync_api import sync_playwright,expect
code="""
import {createRoot} from 'react-dom/client';
import {useState} from 'react';
import Store from './app/Store';
import Editor from './app/admin/FeatureEditor';
import {seed} from './app/data';
const name="Mecanism|Механизм";
const products=['Eurobook|Еврокнижка','Delfin|Дельфин'].map((value,i)=>({...seed.products[0],id:i+10,title:'Model '+i,features:[{name,value}]}));
function Test(){
const [attrs,change]=useState([]);
return <><Editor title="Canapele" products={products} product={{...products[0],features:attrs}} change={change}/>
<Store product={null} category={0} data={{...seed,products}} initial={location.pathname.slice(1)}/></>}
createRoot(document.querySelector('#app')).render(<Test/>)
"""
js=subprocess.check_output(["node_modules/.bin/esbuild","--bundle","--loader=tsx","--jsx=automatic"],input=code,text=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for lang in ["ro","ru"]:
        p=browser.new_page()
        p.set_default_timeout(6000)
        p.route("**/*",lambda r:r.fulfill(content_type="text/html",body='<meta charset="utf-8"><div id="app"></div>'))
        p.goto("http://localhost/"+lang)
        p.add_script_tag(content=js)
        loc=p.locator
        expect(loc(".feature-filter")).to_have_attribute("aria-label","Mecanism" if lang=="ro" else "Механизм")
        loc(".feature-filter").select_option(index=2)
        expect(loc(".cards").first.locator(".card")).to_have_count(1)
        expect(loc(".cards").first).to_contain_text("Model 1")
        loc("#results button").click()
        expect(loc(".cards").first.locator(".card")).to_have_count(2)
        loc(".feature-editor summary").click()
        loc(".feature-editor select").select_option("Mecanism|Механизм")
        loc(".feature-editor input").nth(2).fill("Delfin")
        expect(loc(".feature-editor input").nth(3)).to_have_value("Дельфин")
        expect(loc(".feature-editor [role=alert]")).to_have_count(0)
        print(lang,"OK")
