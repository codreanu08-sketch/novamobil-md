"""Standalone browser check using a synthetic full specification sheet."""
import os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    bundle = Path(temp)/"panel.js"
    subprocess.run(["node_modules/.bin/esbuild","--bundle","--jsx=automatic","--loader=tsx","--outfile="+str(bundle)],check=True,input=b"""
    import {createRoot} from 'react-dom/client'
    import ProductSpecs from './app/ProductSpecs'
    import {items} from './app/data'
    import {presets,commonFeatures} from './app/lib/features'
    const features=[...presets.canapele,...commonFeatures].map((name,i)=>({name,value:"A".repeat(77)+"|"+i}))
    createRoot(document.body).render(<ProductSpecs product={{...items[0],features}} ru={document.documentElement.lang==="ru"} size={1} color={0}/>)
    """)
    b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width in (320,390,768,1440):
        for lang in ("ro","ru"):
            p=b.new_page(viewport={"width":width,"height":840})
            p.set_content(f'<html lang="{lang}"><body></body></html>')
            p.add_style_tag(path=str(bundle.with_suffix(".css")))
            p.add_script_tag(path=str(bundle))
            rows=p.locator("dt")
            expect(rows).to_have_count(28)
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            search=p.get_by_role("searchbox")
            search.fill("garantie" if lang=="ro" else "ГАРАНТИЯ")
            expect(rows).to_have_count(1)
            search.fill("xyz")
            expect(rows).to_have_count(0)
            p.get_by_role("button").click()
            expect(rows).to_have_count(28)
            p.close()
            print(width,lang,"OK")
