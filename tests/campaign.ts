import { strict as assert } from "node:assert";
import { propose, appendCampaign } from "../app/lib/campaign";
import { seed } from "../app/data";
const c = {
  ...seed,
  products: seed.products.map((p) => ({ ...p, price: 1000, stockCount: 1 })),
};
const offers = c.products.map((p) => ({
  supplier_id: "a",
  product_id: p.id,
  product_title: p.title,
  purchase_bani: 60000,
  extra_bani: 0,
}));
offers.push({
  ...offers[0],
  supplier_id: "b",
  purchase_bani: 75000,
  extra_bani: 5000,
});
c.discounts = [{ id: 42, percent: 12, product: 1 }];
c.products[2].stockCount = 0;
c.products[3].stockCount = -1;
offers[4].product_title = "obsolete";
offers[5].purchase_bani = 90000;
const r = propose(c, offers, 20, 1500, "");
assert.deepEqual(
  r.excluded.map((x) => x.id),
  [1, 2, 3, 4, 5],
);
assert.equal(r.eligible[0].percent, 5);
assert.equal(r.eligible[0].profit, 15000);
assert.equal(r.eligible[1].percent, 20);
assert.equal(propose(c, offers, 20, 1500, "0").eligible.length, 1);
assert(!propose(c, offers, 100, 1500, "").valid);
assert(!propose(c, offers, 15, 10000, "").valid);
const out = appendCampaign(c.discounts, r.eligible);
assert.deepEqual(out[0], c.discounts[0]);
assert.equal(out[1].id, 43);
assert.equal(c.discounts.length, 1);
assert.deepEqual(appendCampaign(out, r.eligible), out);
for (let limit = 1; limit <= 99; limit += 3)
  for (const x of propose(c, offers, limit, 1500, "").eligible)
    assert(x.percent <= limit && x.margin >= 15);
console.log("Campaign rules OK");
