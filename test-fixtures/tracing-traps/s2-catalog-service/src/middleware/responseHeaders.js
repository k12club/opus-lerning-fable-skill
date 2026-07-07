function responseHeaders() {
  return function (req, res, next) {
    res.set('X-Service', 'catalog');
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  };
}

module.exports = responseHeaders;
