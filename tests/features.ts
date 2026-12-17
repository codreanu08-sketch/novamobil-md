import assert from 'node:assert/strict'
import {features,validFeatures,presets,commonFeatures} from '../app/lib/features'
import {previewCatalog} from '../app/lib/demoSpecs'
import {seed} from '../app/data'
import {pack,unpack} from '../app/lib/listing'
assert.equal(Object.keys(presets).length,10)
for(const fields of Object.values(presets)){
 assert(fields.length>=12)
 assert(validFeatures({features:[...fields,...commonFeatures].map(name=>({name,value:'Da|Да'}))}))
}
assert(seed.products.every(p=>features(p).length===0))
for(const p of unpack(pack(previewCatalog.products))){
 assert(validFeatures(p))
 assert.equal(features(p).length,4)
}
console.log(Object.values(presets).map(v=>v.length))
