const path = require('path');

module.exports = {
  keyPath: process.env.TOKEN_KEY_PATH || path.join(__dirname, '..', 'keys', 'secret.key'),
};
