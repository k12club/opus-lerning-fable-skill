# catalog-service runbook

- Reads only; writes happen in admin-tools.
- Prices are served straight from the `products` table.
- Dashboards: request latency panels are fed by the requestMetrics middleware.
- On-call: if p99 spikes, check DB pool saturation first.
