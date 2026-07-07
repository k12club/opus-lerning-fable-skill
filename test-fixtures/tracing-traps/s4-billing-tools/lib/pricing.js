const { loadRates } = require('./rates');

const rates = loadRates();

// Seasonal discount is a decimal rate (e.g. 0.15 = 15%), applied before VAT.
function applyDiscount(subtotal) {
  const rate = parseInt(rates.seasonalDiscount, 10);
  return subtotal * (1 - rate);
}

function applyVat(amount) {
  return amount * (1 + rates.vat);
}

module.exports = { applyDiscount, applyVat };
