import { strict as assert } from "node:assert";
import { alertStatus, notifyOrder } from "../app/lib/orderAlerts";
async function test() {
  const order = { orderNumber: "TEST001", units: 3, total: 4590 };
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
  const requests: string[] = [];
  global.fetch = async (_, init) => {
    requests.push(String(init?.body));
    return Response.json({ ok: true });
  };
  assert.equal(await notifyOrder(order), "disabled");
  process.env.TELEGRAM_BOT_TOKEN = "12345:test-only";
  process.env.TELEGRAM_CHAT_ID = "-111";
  process.env.PUBLIC_SITE = "true";
  process.env.PUBLIC_DEMO = "true";
  assert.equal(alertStatus(), "paused");
  assert.equal(await notifyOrder(order), "disabled");
  assert.equal(requests.length, 0);
  process.env.PUBLIC_DEMO = "false";
  assert.equal(await notifyOrder(order), "sent");
  assert.equal(requests.length, 1);
  const out = JSON.parse(requests[0]);
  assert.equal(out.chat_id, "-111");
  assert(
    out.text.includes("TEST001") &&
      out.text.includes("Bucăți: 3") &&
      out.text.includes("MDL"),
  );
  assert(!requests[0].includes("test-only"));
  global.fetch = async () => {
    throw Error("offline");
  };
  assert.equal(await notifyOrder(order), "failed");
  console.log("Order alerts OK");
}
void test();
