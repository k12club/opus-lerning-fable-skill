const crypto = require('crypto');

function requestId() {
  return crypto.randomBytes(8).toString('hex');
}

module.exports = { requestId };
