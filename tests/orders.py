import os
from playwright.sync_api import sync_playwright
with sync_playwright() as a:
 b=a.chromium.launch(headless=True,executable_path=os.getenv("CHROMIUM_PATH"))
 for w in (375,1440):
  t=b.new_page(http_credentials={"username":"preview","password":os.getenv("PREVIEW_PASSWORD","local-only-test")},viewport={'width':w,'height':900})
  t.set_default_timeout(8000)
  t.add_init_script("localStorage.setItem('nova-analytics-consent','no')")
  errors=[]
  t.on('pageerror',lambda x:errors.append(str(x)[:100]))
  base='http://127.0.0.1:3023'
  t.goto(base+"/admin",wait_until="networkidle")
  calls=[]
  rows=[dict(id=str(i),phone=number,name="Test",city="Chișinău",status=status,orderSource="nova_orders",items=[dict(title="Pat Luna",size="160x200",color="Bej",quantity=1,unitPrice=900)],total=800,discount=100,subtotal=900) for i,(number,status) in enumerate([("060123456","Nouă"),("+37360123456","Livrată")])]
  def mock(route):
   body=route.request.post_data_json
   calls.append(body)
   if "status" in body: rows[int(body["id"])]["status"]=body["status"]
   route.fulfill(json=dict(orders=rows,analytics={},leads=[]))
  t.route("**/api/manage",mock)
  t.get_by_text("Acces cu token existent").click()
  t.get_by_label("Token administrator").fill("local-test")
  t.get_by_text("Intră în panou").click()
  t.get_by_role("tab",name="Comenzi",exact=True).click()
  el=t.locator(".nm-orders article")
  assert el.count()==2
  assert "Bej" in el.first.inner_text() and "800 MDL" in el.first.inner_text()
  t.get_by_label("Caută comenzi").fill("chisinau")
  assert el.count()==2
  t.get_by_label("Filtrează după statut").select_option("Nouă")
  assert el.count()==1
  assert t.evaluate("document.body.scrollWidth<=innerWidth")
  t.once("dialog",lambda d:d.accept())
  el.locator("select").select_option("Confirmată")
  el.first.wait_for(state="detached")
  assert calls[-1]==dict(id="0",orderSource="nova_orders",status="Confirmată")
  t.get_by_role("tab",name="Clienți",exact=True).click()
  assert el.count()==1 and el.locator("details").count()==2
  assert not errors,errors
  print(w,"OK")
  t.close()
