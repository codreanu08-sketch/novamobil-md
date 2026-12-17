import assert from 'node:assert/strict'
import {items} from '../app/data'
import {listing,readListing,restoredListing,rankMatches,priceLookup} from '../app/lib/listing'
const rows=[0,-1,3].map((stockCount,id)=>({...items[id],stockCount}))
const {limits,sort}=readListing({sort:"relevance"},20000)
assert.deepEqual(listing(rows,limits,sort,priceLookup([])).map(p=>p.id),[2,1,0])
assert.equal(rankMatches(rows,['oliva'],s=>s.toLowerCase())[0].id,0)
assert.equal(rankMatches(rows,['кровать'],s=>s.toLowerCase())[0].id,1)
assert.equal(restoredListing('#catalog-0?page=2&sort=relevance&min=100&evil=123',0,20000),'?page=2&min=100&sort=relevance')
assert.equal(restoredListing('#catalog-1?sort=up',0,20000),'')
