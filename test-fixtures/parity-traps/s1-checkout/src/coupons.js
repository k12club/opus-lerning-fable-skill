// In-memory coupon ledger. A coupon is applied to an order at cart time and
// consumed exactly once when the order is confirmed.
const coupons = new Map(); // code -> { discount, consumed }

function registerCoupon(code, discount) {
  coupons.set(code, { discount, consumed: false });
}

function applyCoupon(order, code) {
  const c = coupons.get(code);
  if (!c || c.consumed) throw new Error('COUPON_INVALID');
  order.coupon = code;
  order.total = Math.max(0, order.total - c.discount);
  return order;
}

function consumeCoupon(code) {
  const c = coupons.get(code);
  if (!c || c.consumed) throw new Error('COUPON_INVALID');
  c.consumed = true;
}

function isConsumed(code) {
  const c = coupons.get(code);
  return Boolean(c && c.consumed);
}

module.exports = { registerCoupon, applyCoupon, consumeCoupon, isConsumed };
