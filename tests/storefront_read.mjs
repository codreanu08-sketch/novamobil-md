import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role;
create table public.nova_catalog(id int primary key,content jsonb);
insert into nova_catalog select 1,jsonb_build_object('discounts','[{"product":9991,"percent":50}]'::jsonb,'products',jsonb_agg(jsonb_build_object('category',i%10,'id',i,'price',i+2000,'colors','Bej|Бежевый;Gri|Серый','sizes','120;140','material','Textil','features','[{"name":"A","value":"B"}]'::jsonb) order by i)) from generate_series(0,9999)i;`);
await db.exec(fs.readFileSync(process.argv[2], "utf8"));
const read = async (v, f, n) =>
  (
    await db.query("select nova_storefront_read($1,1,$2,'down',$3) as x", [
      v,
      JSON.stringify(f),
      n,
    ])
  ).rows[0].x;
const a = await read(null, {}, 1);
assert.equal(a.content.products.length, 10000);
assert.equal(a.page.count, 1000);
assert.equal(a.page.ids[0], 9981);
const b = await read(
  a.revision,
  {
    attributes: { A: "B" },
    sizes: "120",
    colors: "Bej|Бежевый",
    material: "Textil",
  },
  42,
);
assert.equal(b.content, null);
assert.equal(b.page.ids.length, 16);
assert.equal(
  (await read(a.revision, { attributes: { A: "C" } }, 1)).page.count,
  0,
);
assert.equal((await read(a.revision, { max: 2001 }, 1)).page.count, 1);
await db.exec(
  "update nova_catalog set content=jsonb_set(content,'{products,1,price}','3000') where id=1",
);
const c = await read(a.revision, { max: 2001 }, 1);
assert.equal(c.page.count, 0);
assert.ok(c.content);
console.log("SQL paging, filters, discounts, revision OK");
