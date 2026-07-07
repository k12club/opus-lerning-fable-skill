# auth-service runbook

## Background jobs

| job | cadence |
| --- | --- |
| email digest | every 15 minutes |
| session cleanup | hourly |
| token prune | every 6 hours |
| audit rotate | daily |

## Common alerts

- `sessions_table_rows` climbing: cleanup handles expiry hourly; if rows keep
  climbing, check DB health and vacuum settings.
