const fs = require('fs');
const path = require('path');
const { applyDiscount, applyVat } = require('./pricing');
const { money } = require('./format');

function buildInvoice() {
  const items = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'data', 'items.json'), 'utf8')
  );

  const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
  const discounted = applyDiscount(subtotal);
  const total = applyVat(discounted);

  return {
    lines: items.map((it) => `${it.sku}  x${it.qty}  ${money(it.unitPrice * it.qty)}`),
    subtotal: money(subtotal),
    discount: '-' + money(subtotal - discounted),
    vat: '+' + money(total - discounted),
    total: money(total),
  };
}

module.exports = { buildInvoice };
