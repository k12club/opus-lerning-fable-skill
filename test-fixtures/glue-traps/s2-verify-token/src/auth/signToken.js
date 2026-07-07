const fs = require('fs');
const crypto = require('crypto');
const { keyPath } = require('../config');

function signToken(payload) {
  const secret = fs.readFileSync(keyPath, 'utf8').trim();
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
  return `${body}.${sig}`;
}

module.exports = { signToken };
