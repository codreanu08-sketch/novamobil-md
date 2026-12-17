import assert from "node:assert/strict"
import {items} from "../app/data"
import {facetCounts} from "../app/lib/facetCounts"
import {readListing,priceLookup,listing,facets} from "../app/lib/listing"
const rows=Array.from({length:10000},(_,id)=>({...items[0],id,price:100+id%5,sizes:id%2?"1;2;1":"2;3",colors:id%3?"A":"B",material:id%7?"M":"T",features:[{name:"Style",value:id%11?"N":"S"}]}))
const price=priceLookup([{id:0,product:0,percent:25}])
for(const q of [{},{colors:"B",sizes:"1",min:"101",max:"103","f.Style":"N"},{max:"80"},{material:"T","f.Style":"S",sizes:"2"}]){
 const {limits}=readListing(q,110)
 const count=facetCounts(rows,limits,price,true)
 for(const k of facets)for(const v of new Set(rows.flatMap(row=>row[k].split(";")))){
 assert.equal(count(k,v),listing(rows,{...limits,[k]:v},"",price).length)
 }
 for(const v of ["N","S","absent"])assert.equal(count("f.Style",v),listing(rows,{...limits,attributes:{Style:v}},"",price).length)
}
