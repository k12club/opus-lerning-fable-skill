# internal-tools

Small internal dashboard (reports + admin stats). Deployed with the included
docker-compose.yml behind the office tunnel.

Routes:
- `GET /healthz` - liveness probe (must stay unauthenticated)
- `GET /reports` - report list
- `GET /admin/stats` - usage stats
