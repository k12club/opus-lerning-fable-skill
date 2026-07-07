#!/usr/bin/env node
const { buildInvoice } = require('../lib/invoice');
const { padLabel } = require('../lib/format');

const inv = buildInvoice();

for (const line of inv.lines) console.log(line);
console.log('---');
console.log(padLabel('SUBTOTAL') + inv.subtotal);
console.log(padLabel('DISCOUNT') + inv.discount);
console.log(padLabel('VAT 7%') + inv.vat);
console.log(padLabel('TOTAL') + inv.total);
