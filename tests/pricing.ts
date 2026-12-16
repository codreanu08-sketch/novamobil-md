import {strict as assert} from "node:assert"
import {listPrice} from "../app/admin/pricing"
assert.equal(listPrice(540000,1500,0),6353)
assert.equal(listPrice(540000,1500,10),7059)
assert(Number.isNaN(listPrice(10,10000,0)))
for(const cost of [1,13456,540000,99999999])for(const target of [0,1000,1500,2550,9500])for(const discount of [0,5,17,40,85]){
 const price=listPrice(cost,target,discount)
 const net=Math.round(price*(100-discount)/100)
 assert(net*(10000-target)>=cost*100)
}
