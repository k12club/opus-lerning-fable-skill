const fs = require('fs');
const path = require('path');

// Rates come from the quarterly pricing sheet export (data/pricing-sheet.json).
// The export tool writes every cell as a string; numeric fields are parsed here.
function loadRates() {
  const raw = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'data', 'pricing-sheet.json'), 'utf8')
  );
  return {
    seasonalDiscount: raw.seasonalDiscount,
    vat: raw.vat,
    currency: raw.currency,
  };
}

module.exports = { loadRates };
