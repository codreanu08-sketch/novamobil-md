import assert from "node:assert/strict";
import {seed} from "../app/data";
import {auditProducts,productSeo} from "../app/lib/seo";
const p=seed.products[0];
const rows=auditProducts([p,{...p,id:999}]);
assert(rows.every(r=>r.duplicates.length && r.score<=85));
assert(auditProducts([{...p,title:"",image:"",material:""}])[0].issues.length>=3);
assert.notEqual(productSeo(p,"ro").title,productSeo(p,"ru").title);
console.log("SEO OK")
