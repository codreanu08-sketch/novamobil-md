"""Run from project root after npm ci. Build a private, synthetic 10k demo."""
import os, shutil, subprocess, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

def verify():
    with sync_playwright() as pw:
     b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
     p=b.new_page(viewport={'width':390,'height':810})
     p.set_default_timeout(9000)
     p.on('pageerror',lambda e:print('ERR',str(e)[:140]))
     p.on('response',lambda r: print("bad",r.status,r.url[:80]) if r.status>=400 else None)
     url='http://127.0.0.1:3031/ro/c/1-paturi'
     r=p.goto(url,wait_until='networkidle')
     print(r.status,len(r.body()),p.locator('.card').count(),p.locator('.nm-pages').first.inner_text(),flush=True)
     assert p.locator('.card').count()==24
     p.locator('.nm-pages a').nth(1).click()
     p.wait_for_load_state('networkidle')
     print(p.url,p.locator('.card .name').first.inner_text(),flush=True)
     p.locator('.nm-filter-switch').click()
     p.locator('#shop-filters select').last.select_option('down')
     print(p.url,p.locator('.card .name').first.inner_text(),flush=True)
     assert '9991' in p.locator('.card .name').first.inner_text()
     assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
     p.reload(wait_until='networkidle')
     assert '9991' in p.locator('.card .name').first.inner_text()
     assert p.locator('.card img').first.evaluate("i=>i.naturalWidth>0")
     print('image',p.locator('.card img').first.evaluate("i=>i.currentSrc"))
     p.goto(url+'?page=42',wait_until='networkidle')
     assert p.locator('.card').count()==16
     p.goto(url+'?max=1000',wait_until='networkidle')
     assert p.locator('.card').count()==0
     print('end ok')
     p.goto(url,wait_until="networkidle")
     for tool in ["Favorite","Compară"]:
      p.locator('.card [aria-label="'+tool+'"]').first.click()
     p.locator('.nm-more-size').first.click()
     p.locator('.quick .green').click()
     p.locator('.close').first.click()
     p.locator('.nm-pages a').nth(1).click()
     p.wait_for_load_state('networkidle')
     data=p.evaluate("JSON.parse(localStorage.nova3)")
     assert data['fav']==[1] and data['cmp']==[1] and data['bag'][0]["id"]==1
     print("cross-page OK")

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    for folder in ('app','public'):
        shutil.copytree(folder,root/folder)
    for filename in ('proxy.ts','next.config.mjs','postcss.config.mjs','tsconfig.json','package.json','package-lock.json'):
        shutil.copy(filename,root)
    (root/'node_modules').symlink_to(Path('node_modules').resolve(),target_is_directory=True)
    with (root/'app/data.ts').open('a') as fixture:
        fixture.write("""
seed.products=Array.from({length:10000},(_,id)=>{
 const base=items[id%10];
 if(id<10)return base;
 return {...base,id,title:"Model "+id+"|Модель "+id,price:2000+id,gallery:[{kind:"photo",src:"/1.webp",ro:"extra-"+id,ru:"test"}]};
});
""")
    env={k:v for k,v in os.environ.items() if not k.startswith(('SUPABASE_', 'NEXT_PUBLIC_'))}
    env['PUBLIC_DEMO']='true'
    subprocess.run(['npm','run','build'],cwd=root,env=env,check=True)
    server=subprocess.Popen(['node_modules/.bin/next','start','-H','127.0.0.1','-p','3031'],cwd=root,env=env)
    try:
        time.sleep(2)
        assert server.poll() is None
        verify()
    finally:
        server.terminate()
        server.wait()
