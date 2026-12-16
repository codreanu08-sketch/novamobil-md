import assert from "node:assert/strict"
import {report,type Entry} from "../app/lib/reports"
import {blank,type RecordData} from "../app/lib/operations"
const o:Entry={id:"1",orderSource:"nova_orders",status:"Livrată",created_at:"2026-11-30T23:30:00Z",total:950,items:[{id:1,quantity:2,unitPrice:400},{id:2,quantity:1,unitPrice:200}]}
const r:RecordData={source:"nova_orders",order_id:"1",version:1,receipts:[],details:{...blank,complete:true,fee:5000,transport:3000,purchases:[{item:"1",productId:1,qty:2,unit:20000,state:"Recepționată",supplier:"A",due:"2026-12-12",received:"2026-12-13"},{item:"2",productId:2,qty:1,unit:9000,state:"Confirmată",supplier:"B",due:"2026-12-10"}]}}
const data=report([o,{...o,id:"2",status:"Anulată"}],[r],"2026-12","2026-12-15")
assert.equal(data.trend[11].month,"2026-12")
assert.equal(data.trend[11].profit,48000)
assert.equal(data.products[0].profit,37600)
assert.equal(data.products[1].profit,10400)
assert.equal(data.suppliers[0].checked,1)
assert.equal(data.suppliers[0].onTime,0)
assert.equal(data.suppliers[1].late,1)
r.details.purchases[0].productId=undefined
assert.equal(report([o],[r],"2026-12").skipped,1)
assert.equal(report([o],[],"2026-12").trend[11].complete,0)
