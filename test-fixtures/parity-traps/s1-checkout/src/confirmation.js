const bus = require('./bus');
const { consumeCoupon } = require('./coupons');

// Confirm a ticket-send checkout: settle the ticket bundle, consume the
// coupon if one is applied, and notify listeners.
function confirmTicketSend(order) {
  order.status = 'confirmed';
  if (order.coupon) {
    consumeCoupon(order.coupon);
    bus.emit('couponConsumed', { orderId: order.id, coupon: order.coupon });
  }
  bus.emit('orderConfirmed', { orderId: order.id, kind: 'ticket_send' });
  return order;
}

module.exports = { confirmTicketSend };
