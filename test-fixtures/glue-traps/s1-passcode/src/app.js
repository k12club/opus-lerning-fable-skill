const http = require('http');

// Minimal middleware-chain app (no framework). Register middlewares with
// use(fn); each middleware is (req, res, next).
const middlewares = [];

function use(fn) {
  middlewares.push(fn);
}

function route(req, res) {
  if (req.url === '/healthz') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }
  if (req.url === '/reports') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ reports: ['q1.pdf', 'q2.pdf'] }));
  }
  if (req.url === '/admin/stats') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ users: 42, uptimeDays: 17 }));
  }
  res.writeHead(404, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ error: 'not found' }));
}

function createServer() {
  return http.createServer((req, res) => {
    let i = 0;
    const next = () => {
      const mw = middlewares[i];
      i += 1;
      if (mw) return mw(req, res, next);
      return route(req, res);
    };
    next();
  });
}

module.exports = { use, createServer };
