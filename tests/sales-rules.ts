// Run with esbuild tests/sales-rules.ts --bundle --platform=node | node
import assert from "node:assert/strict";
import {items} from "../app/data";
import {recommend,validSales,type Product} from "../app/lib/sales";
const table:Product={...items[5],price:1000}
const chair=items[6]
const premium={...table,id:99,price:1250}
const pool=[table,chair,premium]
function check(sale=1250,skip:number[]=[]){
 return recommend(table,table.sizes.split(";")[0],pool,x=>x.category===5?"mese":"scaune",x=>x.id===99?sale:x.price,s=>s,new Set(skip),true).map(x=>[x.item.id,x.upgrade])
}
assert.deepEqual(check(),[[99,true],[6,false]])
assert.deepEqual(check(900),[[6,false]])
assert.deepEqual(check(1351,[6]),[])
premium.stockCount=0
assert.deepEqual(check(),[[6,false]])
premium.stockCount=3
table.sales={mode:"manual",upgrade:99,extras:[6]}
assert(validSales(table,pool))
assert.deepEqual(check(1800),[[99,true],[6,false]])
assert.deepEqual(check(1800,[99,6]),[])
table.sales.extras=[5]
assert(!validSales(table,pool))
table.sales={mode:"off",upgrade:null,extras:[]}
assert.deepEqual(check(),[])
const bed=items[1],mattress=items[2]
for(const size of ["160 × 200","180 × 200"]){
 const result=recommend(bed,size,[bed,mattress],x=>x===bed?"paturi":"saltele",x=>x.price,x=>x,new Set(),true)
 if(size.startsWith("160")){assert.equal(result[0].index,1);assert(result[0].locked)}
 else assert.equal(result.length,0)
}
console.log("Sales rules OK")
