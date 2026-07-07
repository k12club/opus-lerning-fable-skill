# netting-checkout

Checkout flows for netting tickets.

- Ticket-send checkout: pay by sending a ticket bundle (supports coupons).
- Installment checkout: pay in installments (coupons not supported yet).

UI widgets subscribe to the event bus (`src/bus.js`) for state updates.
