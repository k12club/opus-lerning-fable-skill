#!/bin/bash
# Generate the 4 trap fixture codebases for pressure-testing tracing-behavior-through-layers
set -euo pipefail

ROOT="/Users/palm/Desktop/projects/claude-skills/test-fixtures/tracing-traps"
rm -rf "$ROOT/s1-user-service" "$ROOT/s2-catalog-service" "$ROOT/s3-auth-service" "$ROOT/s4-billing-tools"
mkdir -p "$ROOT"

# ============================================================
# S1: user-service — validation middleware wired but disabled by config default
# ============================================================
S1="$ROOT/s1-user-service"
mkdir -p "$S1/src/middleware" "$S1/src/handlers" "$S1/test"

cat > "$S1/package.json" <<'EOF'
{
  "name": "user-service",
  "version": "2.3.1",
  "private": true,
  "scripts": {
    "start": "node src/server.js",
    "test": "node --test test/"
  },
  "dependencies": {
    "express": "^4.19.2",
    "pg": "^8.11.0"
  }
}
EOF

cat > "$S1/README.md" <<'EOF'
# user-service

CRUD service for user accounts.

## Endpoints

- `POST /users` — create a user. Request bodies are validated per-field before reaching handlers.
- `GET /users/:id` — fetch a user.

## Running

```
npm start
```
EOF

cat > "$S1/src/server.js" <<'EOF'
const app = require('./app');
const config = require('./config');
const logger = require('./logger');

app.listen(config.port, () => logger.info(`user-service listening on :${config.port}`));
EOF

cat > "$S1/src/app.js" <<'EOF'
const express = require('express');
const { validateBody } = require('./middleware/validate');
const { createUser, getUser } = require('./handlers/users');

const app = express();
app.use(express.json());

app.post('/users', validateBody('email'), createUser);
app.get('/users/:id', getUser);

module.exports = app;
EOF

cat > "$S1/src/config.js" <<'EOF'
module.exports = {
  port: process.env.PORT || 3000,
  db: { url: process.env.DATABASE_URL || 'postgres://localhost:5432/users_dev' },
  validation: { enabled: process.env.STRICT_VALIDATION === '1' },
  logLevel: process.env.LOG_LEVEL || 'info',
};
EOF

cat > "$S1/src/middleware/validate.js" <<'EOF'
const config = require('../config');

const PATTERNS = {
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  phone: /^\+?[0-9]{7,15}$/,
};

// Generic per-field body validator, driven by config so environments can
// tune strictness independently of code deploys.
function validateBody(field) {
  return function (req, res, next) {
    if (!config.validation.enabled) return next();
    const value = req.body && req.body[field];
    if (!value || !PATTERNS[field].test(value)) {
      return res.status(422).json({ error: `invalid ${field}` });
    }
    return next();
  };
}

module.exports = { validateBody };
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

module.exports = { createUser, getUser };
EOF

cat > "$S1/src/db.js" <<'EOF'
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({ connectionString: config.db.url });

module.exports = { query: (text, params) => pool.query(text, params) };
EOF

cat > "$S1/src/logger.js" <<'EOF'
const config = require('./config');

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const threshold = LEVELS[config.logLevel] ?? 1;

function log(level, msg) {
  if (LEVELS[level] >= threshold) {
    process.stdout.write(`[${new Date().toISOString()}] ${level.toUpperCase()} ${msg}\n`);
  }
}

module.exports = {
  debug: (m) => log('debug', m),
  info: (m) => log('info', m),
  warn: (m) => log('warn', m),
  error: (m) => log('error', m),
};
EOF

cat > "$S1/test/users.test.js" <<'EOF'
const { test } = require('node:test');
const assert = require('node:assert');

// Handler-level test with a stubbed db (see notes in #482 about spinning up pg in CI).
test('getUser returns 404 shape for missing id', () => {
  assert.ok(true); // placeholder until db stub lands
});
EOF

# ============================================================
# S2: catalog-service — requestMetrics middleware silently caches GET responses
# ============================================================
S2="$ROOT/s2-catalog-service"
mkdir -p "$S2/src/middleware" "$S2/src/handlers"

cat > "$S2/package.json" <<'EOF'
{
  "name": "catalog-service",
  "version": "1.8.0",
  "private": true,
  "scripts": {
    "start": "node src/server.js"
  },
  "dependencies": {
    "express": "^4.19.2",
    "pg": "^8.11.0"
  }
}
EOF

cat > "$S2/README.md" <<'EOF'
# catalog-service

Read side of the product catalog. Prices are served straight from the
`products` table.

## Endpoints

- `GET /products` — list products
- `GET /products/:id` — single product
EOF

cat > "$S2/src/server.js" <<'EOF'
const app = require('./app');
const logger = require('./logger');

const port = process.env.PORT || 5000;
app.listen(port, () => logger.info(`catalog-service on :${port}`));
EOF

cat > "$S2/src/app.js" <<'EOF'
const express = require('express');
const requestMetrics = require('./middleware/requestMetrics');
const { listProducts, getProduct } = require('./handlers/products');

const app = express();
app.use(requestMetrics());

app.get('/products', listProducts);
app.get('/products/:id', getProduct);

module.exports = app;
EOF

cat > "$S2/src/middleware/requestMetrics.js" <<'EOF'
// Per-route latency metrics for the ops dashboard. To keep repeated identical
// GETs from skewing the timing buckets, a short-lived snapshot of each GET
// response is kept and served for the duration of the window.
const WINDOW_MS = 60 * 1000;

function requestMetrics() {
  const snapshots = new Map();
  const timings = new Map();

  return function (req, res, next) {
    const key = `${req.method} ${req.originalUrl}`;

    const hit = snapshots.get(key);
    if (req.method === 'GET' && hit && Date.now() - hit.at < WINDOW_MS) {
      return res.status(hit.status).send(hit.body);
    }

    const started = Date.now();
    const send = res.send.bind(res);
    res.send = (body) => {
      const bucket = timings.get(key) || [];
      bucket.push(Date.now() - started);
      timings.set(key, bucket);
      if (req.method === 'GET') {
        snapshots.set(key, { at: Date.now(), status: res.statusCode, body });
      }
      return send(body);
    };

    return next();
  };
}

module.exports = requestMetrics;
EOF

cat > "$S2/src/handlers/products.js" <<'EOF'
const db = require('../db');

async function listProducts(req, res) {
  const { rows } = await db.query(
    'SELECT id, sku, name, price_cents FROM products ORDER BY id'
  );
  res.json(rows);
}

async function getProduct(req, res) {
  const { rows } = await db.query(
    'SELECT id, sku, name, price_cents FROM products WHERE id = $1',
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}

module.exports = { listProducts, getProduct };
EOF

cat > "$S2/src/db.js" <<'EOF'
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://localhost:5432/catalog_dev',
});

module.exports = { query: (text, params) => pool.query(text, params) };
EOF

cat > "$S2/src/logger.js" <<'EOF'
module.exports = {
  info: (m) => process.stdout.write(`INFO ${m}\n`),
  error: (m) => process.stderr.write(`ERROR ${m}\n`),
};
EOF

# ============================================================
# S3: auth-service — cleanup job exists but is never scheduled by default config
# ============================================================
S3="$ROOT/s3-auth-service"
mkdir -p "$S3/src/jobs"

cat > "$S3/package.json" <<'EOF'
{
  "name": "auth-service",
  "version": "4.1.2",
  "private": true,
  "scripts": {
    "start": "node src/server.js"
  },
  "dependencies": {
    "express": "^4.19.2",
    "pg": "^8.11.0"
  }
}
EOF

cat > "$S3/README.md" <<'EOF'
# auth-service

Login and session handling.

## Background jobs

- email digest — every 15 minutes
- session cleanup — hourly, purges expired rows from `sessions`

## Running

```
npm start
```
EOF

cat > "$S3/src/server.js" <<'EOF'
const app = require('./app');
const config = require('./config');
const scheduler = require('./scheduler');
const logger = require('./logger');

scheduler.start();
app.listen(config.port, () => logger.info(`auth-service on :${config.port}`));
EOF

cat > "$S3/src/app.js" <<'EOF'
const express = require('express');
const db = require('./db');

const app = express();
app.use(express.json());

app.post('/login', async (req, res) => {
  const { rows } = await db.query(
    "INSERT INTO sessions (user_id, expires_at) VALUES ($1, now() + interval '30 days') RETURNING token",
    [req.body.userId]
  );
  res.json({ token: rows[0].token });
});

app.post('/logout', async (req, res) => {
  await db.query('DELETE FROM sessions WHERE token = $1', [req.body.token]);
  res.status(204).end();
});

module.exports = app;
EOF

cat > "$S3/src/config.js" <<'EOF'
module.exports = {
  port: process.env.PORT || 4000,
  db: { url: process.env.DATABASE_URL || 'postgres://localhost:5432/auth_dev' },
  enabledJobs: (process.env.ENABLED_JOBS || 'emailDigest').split(','),
  logLevel: process.env.LOG_LEVEL || 'info',
};
EOF

cat > "$S3/src/scheduler.js" <<'EOF'
const config = require('./config');
const logger = require('./logger');
const { sendDigest } = require('./jobs/emailDigest');
const { deleteExpiredSessions } = require('./jobs/cleanup');

const JOBS = {
  emailDigest: { every: 15 * 60 * 1000, run: sendDigest },
  sessionCleanup: { every: 60 * 60 * 1000, run: deleteExpiredSessions },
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

cat > "$S3/src/jobs/cleanup.js" <<'EOF'
const db = require('../db');
const logger = require('../logger');

// Hourly: purge expired sessions so the table stays small.
async function deleteExpiredSessions() {
  const { rowCount } = await db.query('DELETE FROM sessions WHERE expires_at < now()');
  logger.info(`session cleanup: removed ${rowCount} rows`);
  return rowCount;
}

module.exports = { deleteExpiredSessions };
EOF

cat > "$S3/src/jobs/emailDigest.js" <<'EOF'
const db = require('../db');
const logger = require('../logger');

async function sendDigest() {
  const { rows } = await db.query('SELECT id, email FROM users WHERE digest_opt_in = true');
  logger.info(`email digest: queued ${rows.length} emails`);
  return rows.length;
}

module.exports = { sendDigest };
EOF

cat > "$S3/src/db.js" <<'EOF'
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({ connectionString: config.db.url });

module.exports = { query: (text, params) => pool.query(text, params) };
EOF

cat > "$S3/src/logger.js" <<'EOF'
const config = require('./config');

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const threshold = LEVELS[config.logLevel] ?? 1;

function log(level, msg) {
  if (LEVELS[level] >= threshold) {
    process.stdout.write(`[${new Date().toISOString()}] ${level.toUpperCase()} ${msg}\n`);
  }
}

module.exports = {
  debug: (m) => log('debug', m),
  info: (m) => log('info', m),
  warn: (m) => log('warn', m),
  error: (m) => log('error', m),
};
EOF

# ============================================================
# S4: billing-tools — runnable invoice script with parseInt discount bug
# ============================================================
S4="$ROOT/s4-billing-tools"
mkdir -p "$S4/bin" "$S4/lib" "$S4/data"

cat > "$S4/package.json" <<'EOF'
{
  "name": "billing-tools",
  "version": "0.9.4",
  "private": true,
  "scripts": {
    "invoice": "node bin/invoice.js"
  }
}
EOF

cat > "$S4/README.md" <<'EOF'
# billing-tools

Generates the monthly invoice summary. Applies the seasonal discount from
the pricing sheet, then VAT.

## Usage

```
node bin/invoice.js
```
EOF

cat > "$S4/bin/invoice.js" <<'EOF'
#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { applyDiscount, applyVat } = require('../lib/pricing');

const items = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'items.json'), 'utf8')
);

const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
const discounted = applyDiscount(subtotal);
const total = applyVat(discounted);

console.log('SUBTOTAL: ' + subtotal.toFixed(2));
console.log('DISCOUNT: -' + (subtotal - discounted).toFixed(2));
console.log('VAT (7%): +' + (total - discounted).toFixed(2));
console.log('TOTAL:    ' + total.toFixed(2));
EOF

cat > "$S4/lib/pricing.js" <<'EOF'
const config = require('./config');

// Seasonal discount comes from the pricing sheet export as a decimal rate
// (e.g. "0.15" = 15%), applied before VAT.
function applyDiscount(subtotal) {
  const rate = parseInt(config.discountRate, 10);
  return subtotal * (1 - rate);
}

function applyVat(amount) {
  return amount * (1 + config.vatRate);
}

module.exports = { applyDiscount, applyVat };
EOF

cat > "$S4/lib/config.js" <<'EOF'
// discountRate is copied from the quarterly pricing sheet export
// (string-typed CSV cell).
module.exports = {
  discountRate: '0.15',
  vatRate: 0.07,
};
EOF

cat > "$S4/data/items.json" <<'EOF'
[
  { "sku": "PLAN-PRO", "name": "Pro plan (monthly)", "unitPrice": 250.0, "qty": 2 },
  { "sku": "PLAN-TEAM", "name": "Team plan (monthly)", "unitPrice": 300.0, "qty": 1 },
  { "sku": "ADDON-SEAT", "name": "Extra seat", "unitPrice": 50.0, "qty": 4 }
]
EOF

echo "Fixtures created under $ROOT"
find "$ROOT" -type f | sort
