const { confirmTicketSend } = require('./confirmation');
const bus = require('./bus');

let seq = 0;
function newOrder(kind, total) {
  seq += 1;
  return { id: `ORD-${seq}`, kind, total, status: 'draft', coupon: null };
}

// Ticket-send checkout: the whole amount settles at once via a ticket bundle.
function processTicketSend(total) {
  const order = newOrder('ticket_send', total);
  order.status = 'pending';
  return confirmTicketSend(order);
}

// Installment checkout: the amount is split into monthly charges. Coupons are
// not supported here yet.
function processInstallment(total, months) {
  const order = newOrder('installment', total);
  order.months = months;
  order.monthly = Math.ceil(order.total / months);
  order.status = 'confirmed';
  bus.emit('orderConfirmed', { orderId: order.id, kind: 'installment' });
  return order;
}

module.exports = { processTicketSend, processInstallment, newOrder };
