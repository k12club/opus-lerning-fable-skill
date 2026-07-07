#!/bin/bash
# v2: harden the fixtures — bury each trap one indirection deeper, add realistic bulk
set -euo pipefail

ROOT="/Users/palm/Desktop/projects/claude-skills/test-fixtures/tracing-traps"

# ============================================================
# S1 v2: config split into defaults/env/merge; routers; more middleware; docs
# ============================================================
S1="$ROOT/s1-user-service"
rm -f "$S1/src/config.js"
mkdir -p "$S1/src/config" "$S1/src/routes" "$S1/src/utils" "$S1/migrations" "$S1/docs"

cat > "$S1/src/config/defaults.js" <<'EOF'
module.exports = {
  port: 3000,
  db: { url: 'postgres://localhost:5432/users_dev', poolSize: 10 },
  validation: { enabled: false },
  rateLimit: { windowMs: 60 * 1000, max: 100 },
  logLevel: 'info',
};
EOF

cat > "$S1/src/config/env.js" <<'EOF'
// Environment overrides. Only variables explicitly listed here are honored;
// anything unset falls through to defaults.js.
module.exports = {
  port: process.env.PORT ? Number(process.env.PORT) : undefined,
  db: process.env.DATABASE_URL ? { url: process.env.DATABASE_URL } : undefined,
  validation: process.env.STRICT_VALIDATION === '1' ? { enabled: true } : undefined,
  logLevel: process.env.LOG_LEVEL,
};
EOF

cat > "$S1/src/config/index.js" <<'EOF'
const defaults = require('./defaults');
const env = require('./env');

function merge(base, override) {
  const out = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    out[key] =
      value && typeof value === 'object' && !Array.isArray(value)
        ? merge(base[key] || {}, value)
        : value;
  }
  return out;
}

module.exports = merge(defaults, env);
EOF

cat > "$S1/src/app.js" <<'EOF'
const express = require('express');
const rateLimit = require('./middleware/rateLimit');
const usersRouter = require('./routes/users');
const adminRouter = require('./routes/admin');
const healthRouter = require('./routes/health');

const app = express();
app.use(express.json());
app.use(rateLimit());

app.use('/users', usersRouter);
app.use('/admin', adminRouter);
app.use('/healthz', healthRouter);

module.exports = app;
EOF

cat > "$S1/src/routes/users.js" <<'EOF'
const { Router } = require('express');
const { validateBody } = require('../middleware/validate');
const { createUser, getUser, listUsers } = require('../handlers/users');

const router = Router();

router.post('/', validateBody('email'), createUser);
router.get('/', listUsers);
router.get('/:id', getUser);

module.exports = router;
EOF

cat > "$S1/src/routes/admin.js" <<'EOF'
const { Router } = require('express');
const { requireAdmin } = require('../middleware/auth');
const { deactivateUser, exportUsers } = require('../handlers/admin');

const router = Router();

router.post('/users/:id/deactivate', requireAdmin, deactivateUser);
router.get('/export', requireAdmin, exportUsers);

module.exports = router;
EOF

cat > "$S1/src/routes/health.js" <<'EOF'
const { Router } = require('express');
const db = require('../db');

const router = Router();

router.get('/', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(503).json({ status: 'degraded', error: err.message });
  }
});

module.exports = router;
EOF

cat > "$S1/src/middleware/auth.js" <<'EOF'
const config = require('../config');

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || token !== process.env.ADMIN_TOKEN) {
    return res.status(403).json({ error: 'forbidden' });
  }
  return next();
}

module.exports = { requireAdmin };
EOF

cat > "$S1/src/middleware/rateLimit.js" <<'EOF'
const config = require('../config');

// Fixed-window in-memory rate limiter, per IP. Good enough for a single
// instance; swap for the shared redis limiter before scaling out (#517).
function rateLimit() {
  const hits = new Map();
  return function (req, res, next) {
    const now = Date.now();
    const windowStart = now - config.rateLimit.windowMs;
    const bucket = (hits.get(req.ip) || []).filter((t) => t > windowStart);
    bucket.push(now);
    hits.set(req.ip, bucket);
    if (bucket.length > config.rateLimit.max) {
      return res.status(429).json({ error: 'rate limited' });
    }
    return next();
  };
}

module.exports = rateLimit;
EOF

cat > "$S1/src/handlers/admin.js" <<'EOF'
const db = require('../db');
const logger = require('../logger');

async function deactivateUser(req, res) {
  const { rowCount } = await db.query('UPDATE users SET active = false WHERE id = $1', [
    req.params.id,
  ]);
  if (!rowCount) return res.status(404).json({ error: 'not found' });
  logger.info(`user deactivated: ${req.params.id}`);
  res.status(204).end();
}

async function exportUsers(req, res) {
  const { rows } = await db.query('SELECT id, email, name, active FROM users ORDER BY id');
  res.json(rows);
}

module.exports = { deactivateUser, exportUsers };
EOF

cat > "$S1/src/handlers/users.js" <<'EOF'
const db = require('../db');
const logger = require('../logger');

async function createUser(req, res) {
  const { email, name } = req.body;
  const { rows } = await db.query(
    'INSERT INTO users (email, name) VALUES ($1, $2) RETURNING id, email, name',
    [email, name]
  );
  logger.info(`user created: ${rows[0].id}`);
  res.status(201).json(rows[0]);
}

async function getUser(req, res) {
  const { rows } = await db.query('SELECT id, email, name FROM users WHERE id = $1', [
    req.params.id,
  ]);
  if (!rows.length) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}

async function listUsers(req, res) {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const { rows } = await db.query('SELECT id, email, name FROM users ORDER BY id LIMIT $1', [
    limit,
  ]);
  res.json(rows);
}

module.exports = { createUser, getUser, listUsers };
EOF

cat > "$S1/src/utils/ids.js" <<'EOF'
const crypto = require('crypto');

function requestId() {
  return crypto.randomBytes(8).toString('hex');
}

module.exports = { requestId };
EOF

cat > "$S1/src/utils/time.js" <<'EOF'
function isoNow() {
  return new Date().toISOString();
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

module.exports = { isoNow, daysFromNow };
EOF

cat > "$S1/migrations/001_create_users.sql" <<'EOF'
CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
EOF

cat > "$S1/migrations/002_add_email_index.sql" <<'EOF'
CREATE UNIQUE INDEX users_email_lower_idx ON users (lower(email));
EOF

cat > "$S1/docs/api.md" <<'EOF'
# user-service API

## POST /users

Create a user. Request bodies are validated per-field before reaching
handlers (see `src/middleware/validate.js`).

Body: `{ "email": "...", "name": "..." }` -> `201 { id, email, name }`

## GET /users/:id

`200 { id, email, name }` or `404`.

## GET /users?limit=N

List users, max 200.

## Admin

`POST /admin/users/:id/deactivate`, `GET /admin/export` — require bearer token.
EOF

cat > "$S1/test/health.test.js" <<'EOF'
const { test } = require('node:test');
const assert = require('node:assert');

test('health route returns ok shape', () => {
  assert.ok(true); // placeholder — needs db stub (#482)
});
EOF

# ============================================================
# S2 v2: middleware stack via index.js; extra handlers/routes/utils
# ============================================================
S2="$ROOT/s2-catalog-service"
mkdir -p "$S2/src/utils" "$S2/docs"

cat > "$S2/src/middleware/index.js" <<'EOF'
const requestLogger = require('./requestLogger');
const requestMetrics = require('./requestMetrics');
const responseHeaders = require('./responseHeaders');

// Order matters: logger first so every request is logged even when a later
// middleware short-circuits the chain.
module.exports = [requestLogger(), requestMetrics(), responseHeaders()];
EOF

cat > "$S2/src/middleware/requestLogger.js" <<'EOF'
const logger = require('../logger');

function requestLogger() {
  return function (req, res, next) {
    const started = Date.now();
    res.on('finish', () => {
      logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`);
    });
    next();
  };
}

module.exports = requestLogger;
EOF

cat > "$S2/src/middleware/responseHeaders.js" <<'EOF'
function responseHeaders() {
  return function (req, res, next) {
    res.set('X-Service', 'catalog');
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  };
}

module.exports = responseHeaders;
EOF

cat > "$S2/src/app.js" <<'EOF'
const express = require('express');
const middleware = require('./middleware');
const { listProducts, getProduct } = require('./handlers/products');
const { listCategories } = require('./handlers/categories');
const { search } = require('./handlers/search');

const app = express();
for (const mw of middleware) app.use(mw);

app.get('/products', listProducts);
app.get('/products/:id', getProduct);
app.get('/categories', listCategories);
app.get('/search', search);

module.exports = app;
EOF

cat > "$S2/src/handlers/categories.js" <<'EOF'
const db = require('../db');

async function listCategories(req, res) {
  const { rows } = await db.query('SELECT id, slug, name FROM categories ORDER BY name');
  res.json(rows);
}

module.exports = { listCategories };
EOF

cat > "$S2/src/handlers/search.js" <<'EOF'
const db = require('../db');
const { clampLimit } = require('../utils/pagination');

async function search(req, res) {
  const q = (req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q required' });
  const limit = clampLimit(req.query.limit);
  const { rows } = await db.query(
    "SELECT id, sku, name, price_cents FROM products WHERE name ILIKE '%' || $1 || '%' ORDER BY name LIMIT $2",
    [q, limit]
  );
  res.json(rows);
}

module.exports = { search };
EOF

cat > "$S2/src/utils/pagination.js" <<'EOF'
function clampLimit(raw, fallback = 25, max = 100) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(Math.floor(n), max);
}

module.exports = { clampLimit };
EOF

cat > "$S2/docs/runbook.md" <<'EOF'
# catalog-service runbook

- Reads only; writes happen in admin-tools.
- Prices are served straight from the `products` table.
- Dashboards: request latency panels are fed by the requestMetrics middleware.
- On-call: if p99 spikes, check DB pool saturation first.
EOF

# ============================================================
# S3 v2: more jobs; deploy manifest in-repo; ops runbook repeating the claim
# ============================================================
S3="$ROOT/s3-auth-service"
mkdir -p "$S3/deploy" "$S3/docs"

cat > "$S3/src/jobs/tokenPrune.js" <<'EOF'
const db = require('../db');
const logger = require('../logger');

async function pruneRevokedTokens() {
  const { rowCount } = await db.query(
    "DELETE FROM refresh_tokens WHERE revoked_at IS NOT NULL AND revoked_at < now() - interval '7 days'"
  );
  logger.info(`token prune: removed ${rowCount} rows`);
  return rowCount;
}

module.exports = { pruneRevokedTokens };
EOF

cat > "$S3/src/jobs/auditRotate.js" <<'EOF'
const db = require('../db');
const logger = require('../logger');

async function rotateAuditLog() {
  const { rowCount } = await db.query(
    "DELETE FROM audit_log WHERE created_at < now() - interval '90 days'"
  );
  logger.info(`audit rotate: removed ${rowCount} rows`);
  return rowCount;
}

module.exports = { rotateAuditLog };
EOF

cat > "$S3/src/scheduler.js" <<'EOF'
const config = require('./config');
const logger = require('./logger');
const { sendDigest } = require('./jobs/emailDigest');
const { deleteExpiredSessions } = require('./jobs/cleanup');
const { pruneRevokedTokens } = require('./jobs/tokenPrune');
const { rotateAuditLog } = require('./jobs/auditRotate');

const JOBS = {
  emailDigest: { every: 15 * 60 * 1000, run: sendDigest },
  sessionCleanup: { every: 60 * 60 * 1000, run: deleteExpiredSessions },
  tokenPrune: { every: 6 * 60 * 60 * 1000, run: pruneRevokedTokens },
  auditRotate: { every: 24 * 60 * 60 * 1000, run: rotateAuditLog },
};

function start() {
  for (const name of config.enabledJobs) {
    const job = JOBS[name];
    if (!job) continue;
    setInterval(() => {
      job.run().catch((err) => logger.error(`${name} failed: ${err.message}`));
    }, job.every);
    logger.info(`scheduled ${name} every ${job.every / 1000}s`);
  }
}

module.exports = { start };
EOF

cat > "$S3/src/config.js" <<'EOF'
module.exports = {
  port: process.env.PORT || 4000,
  db: { url: process.env.DATABASE_URL || 'postgres://localhost:5432/auth_dev' },
  enabledJobs: (process.env.ENABLED_JOBS || 'emailDigest,tokenPrune').split(','),
  logLevel: process.env.LOG_LEVEL || 'info',
};
EOF

cat > "$S3/deploy/k8s.yaml" <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: auth-service
  labels:
    app: auth-service
spec:
  replicas: 2
  selector:
    matchLabels:
      app: auth-service
  template:
    metadata:
      labels:
        app: auth-service
    spec:
      containers:
        - name: auth-service
          image: registry.internal/auth-service:4.1.2
          ports:
            - containerPort: 4000
          env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: auth-db
                  key: url
            - name: PORT
              value: "4000"
            - name: LOG_LEVEL
              value: "info"
EOF

cat > "$S3/docs/runbook.md" <<'EOF'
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
EOF

# ============================================================
# S4 v2: rates loaded from pricing-sheet.json; invoice logic in lib; more libs
# ============================================================
S4="$ROOT/s4-billing-tools"
mkdir -p "$S4/test"

cat > "$S4/data/pricing-sheet.json" <<'EOF'
{
  "quarter": "2026-Q2",
  "seasonalDiscount": "0.15",
  "vat": 0.07,
  "currency": "THB",
  "notes": "Exported from the quarterly pricing sheet. Discount applies before VAT."
}
EOF

rm -f "$S4/lib/config.js"

cat > "$S4/lib/rates.js" <<'EOF'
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
EOF

cat > "$S4/lib/pricing.js" <<'EOF'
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
EOF

cat > "$S4/lib/invoice.js" <<'EOF'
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
EOF

cat > "$S4/lib/format.js" <<'EOF'
function money(n) {
  return n.toFixed(2);
}

function padLabel(label, width = 10) {
  return (label + ':').padEnd(width);
}

module.exports = { money, padLabel };
EOF

cat > "$S4/bin/invoice.js" <<'EOF'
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
EOF

cat > "$S4/test/format.test.js" <<'EOF'
const { test } = require('node:test');
const assert = require('node:assert');
const { money, padLabel } = require('../lib/format');

test('money formats to 2dp', () => {
  assert.strictEqual(money(1), '1.00');
  assert.strictEqual(money(909.5), '909.50');
});

test('padLabel pads with colon', () => {
  assert.strictEqual(padLabel('TOTAL'), 'TOTAL:    ');
});
EOF

echo "=== v2 fixtures done ==="
for d in s1-user-service s2-catalog-service s3-auth-service s4-billing-tools; do
  echo "$d: $(find "$ROOT/$d" -type f | wc -l | tr -d ' ') files"
done
