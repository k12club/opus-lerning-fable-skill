function requestLog(req, res, next) {
  const started = Date.now();
  res.on('finish', () => {
    process.stdout.write(`${req.method} ${req.url} ${res.statusCode} ${Date.now() - started}ms\n`);
  });
  next();
}

module.exports = { requestLog };
