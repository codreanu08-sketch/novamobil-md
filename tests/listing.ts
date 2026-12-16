import assert from "node:assert/strict";
import { items } from "../app/data";
import {
  pack,
  unpack,
  listing,
  priceLookup,
  pageSize,
  readListing,
  listingQuery,
} from "../app/lib/listing";
for (const n of [0, 10, 2000, 10000]) {
  const samples = Array.from({ length: n }, (_, id) => ({
    ...items[id % 10],
    id,
    title: "Model " + id + "|Модель " + id,
    price: 5000 + id,
    gallery: [{ kind: "photo", src: "/1.webp", ro: "extra-" + id, ru: "test" }],
  }));
  const compact = pack(samples, 1);
  const restored = unpack(compact);
  assert.deepEqual(
    restored,
    samples.map(({ gallery, ...p }) => (p.id === 1 ? { ...p, gallery } : p)),
  );
  const prices = priceLookup([{ id: 1, product: 1, percent: 10 }]);
  const first = readListing({ sort: "down", page: "2" }, 20000);
  const result = listing(restored, first.limits, first.sort, prices);
  assert.equal(result.length, n);
  if (n >= 2000) assert.equal(result[pageSize].id, n - 25);
  console.log(
    n,
    Buffer.byteLength(JSON.stringify(samples)),
    Buffer.byteLength(JSON.stringify(compact)),
  );
}
const { limits } = readListing(
  { colors: "Bej|Бежевый", max: "9000", "f.Test": "Da" },
  15000,
);
assert.deepEqual(
  readListing(
    Object.fromEntries(
      new URLSearchParams(listingQuery(limits, "up", 2, 15000)),
    ),
    15000,
  ),
  { limits, number: 2, sort: "up" },
);
assert.equal(
  listing(
    [
      {
        ...items[1],
        features: [{ name: "Test", value: "Da" }],
      } as (typeof items)[number],
      items[2],
    ],
    limits,
    "up",
    priceLookup([]),
  ).length,
  1,
);
assert.deepEqual(unpack(pack([])), []);
