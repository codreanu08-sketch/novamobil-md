// All amounts are bani. Catalog discounts round the selling price to whole MDL.
export function plan(
  target: number,
  sales: number,
  count: number,
  orders: number,
) {
  const gap = Math.max(0, target - sales),
    left = Math.max(0, orders - count);
  return {
    gap,
    left,
    average: left ? Math.ceil(gap / left) : null,
    needed: sales > 0 && count ? Math.ceil(gap / (sales / count)) : null,
  };
}
export function scenario(
  price: number,
  cost: number,
  margin: number,
  discount: number,
  ad: number,
) {
  const net = Math.round((price * (100 - discount)) / 10000) * 100;
  const profit = net - cost - ad;
  const room = Math.floor((net * (10000 - margin)) / 10000) - cost - ad;
  return { net, profit, room, ok: net > 0 && room >= 0 };
}
