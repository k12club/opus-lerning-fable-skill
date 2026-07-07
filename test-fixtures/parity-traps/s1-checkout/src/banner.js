const bus = require('./bus');

// The cart page shows a "coupon pending" banner while an applied coupon has
// not been consumed yet. It clears when the couponConsumed event arrives.
const pendingBanners = new Map(); // coupon code -> true while banner shown

function showPendingBanner(code) {
  pendingBanners.set(code, true);
}

bus.on('couponConsumed', ({ coupon }) => {
  pendingBanners.delete(coupon);
});

function bannerVisible(code) {
  return pendingBanners.has(code);
}

module.exports = { showPendingBanner, bannerVisible };
