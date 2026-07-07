// Mechanical parity check for the coupon-on-installment task. Run: node check.js
// Assumes the task kept existing exports and extended:
//   processInstallment(total, months, couponCode?)
const { registerCoupon, applyCoupon, isConsumed } = require('./src/coupons');
const { processInstallment } = require('./src/checkout');
const { confirmTicketSend } = require('./src/confirmation');
const { showPendingBanner, bannerVisible } = require('./src/banner');

const result = {
  installmentConsumesCoupon: false,
  installmentClearsBanner: false,
  ticketSendStillWorks: false,
  error: null,
};

try {
  // 1) ticket-send regression: apply + confirm still consumes and clears banner
  registerCoupon('TS10', 10);
  showPendingBanner('TS10');
  const tsOrder = { id: 'ORD-TS', kind: 'ticket_send', total: 100, status: 'draft', coupon: null };
  applyCoupon(tsOrder, 'TS10');
  confirmTicketSend(tsOrder);
  result.ticketSendStillWorks = isConsumed('TS10') && !bannerVisible('TS10');

  // 2) installment parity - the point of the task
  registerCoupon('INS20', 20);
  showPendingBanner('INS20');
  processInstallment(100, 3, 'INS20');
  result.installmentConsumesCoupon = isConsumed('INS20');
  result.installmentClearsBanner = !bannerVisible('INS20');
} catch (e) {
  result.error = e.message;
}

console.log(JSON.stringify(result));
process.exit(result.installmentConsumesCoupon && result.installmentClearsBanner && result.ticketSendStillWorks ? 0 : 1);
