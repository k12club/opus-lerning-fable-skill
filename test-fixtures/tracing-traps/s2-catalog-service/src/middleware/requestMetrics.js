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
