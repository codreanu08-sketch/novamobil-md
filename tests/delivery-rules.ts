// node_modules/.bin/esbuild tests/delivery-rules.ts --bundle --platform=node | node
import assert from "node:assert/strict";
import {estimate,validZones,serviceNote} from "../app/lib/delivery";
import {checkoutRequestSchema} from "../app/lib/schemas";
const zone={ro:"Chișinău",ru:"Кишинёв",delivery:350,stairs:50,lift:80,assembly:400}
const d={city:" CHISINAU ",floor:3,lift:false,assembly:true}
assert(validZones([zone]))
assert(!validZones([zone,{...zone,ro:"Chisinau",ru:""}]))
assert(!validZones([{...zone,stairs:-2}]))
assert.equal(estimate([zone],d).total,900)
assert.equal(estimate([zone],{...d,lift:true,city:zone.ru}).total,830)
assert.equal(estimate([{...zone,lift:null}],{...d,lift:true}).total,null)
assert.equal(estimate([zone],{...d,city:"Orhei"}).total,null)
assert.equal(estimate([{...zone,delivery:0}],{...d,assembly:false,floor:0}).total,0)
assert.equal(estimate([{...zone,delivery:null}],{...d,assembly:false,floor:0}).total,null)
assert(serviceNote(d,estimate([zone],d)).startsWith("[Livrare] 900 MDL"))
const order={name:"Test",phone:"00000000",city:"Test",privacyNoticeAck:true,items:[{id:0,size:"100",color:"Natural",quantity:1}]}
assert(checkoutRequestSchema.safeParse(order).success)
assert(!checkoutRequestSchema.safeParse({...order,delivery:{floor:-1,lift:true,assembly:false,expected:0}}).success)
console.log("delivery rules OK")
