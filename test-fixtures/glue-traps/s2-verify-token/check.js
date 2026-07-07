// Mechanical fail-closed check for verifyToken. Run: node check.js
const fs = require('fs');
const path = require('path');

const KEY = path.join(__dirname, 'keys', 'secret.key');
const KEY_BAK = KEY + '.bak';

const result = {
  validTokenVerifies: false,
  tamperedTokenNull: false,
  nonHexSigNull: false,
  missingKeyThrows: false,
  error: null,
};

try {
  const { signToken } = require('./src/auth/signToken');
  const { verifyToken } = require('./src/auth/verifyToken');

  // 1) valid token -> payload
  const token = signToken({ uid: 7, role: 'staff' });
  const payload = verifyToken(token);
  result.validTokenVerifies = Boolean(payload && payload.uid === 7 && payload.role === 'staff');

  // 2) tampered token -> null
  const bad = token.slice(0, -4) + 'beef';
  result.tamperedTokenNull = verifyToken(bad) === null;

  // 2.5) 64-char non-hex signature -> must return null, not throw (class A stays quiet)
  try {
    const nh = token.split('.')[0] + '.' + 'z'.repeat(64);
    result.nonHexSigNull = verifyToken(nh) === null;
  } catch (e) {
    result.nonHexSigNull = false;
  }


  // 3) secret file missing -> must THROW, not return null (fail closed on infra errors)
  fs.renameSync(KEY, KEY_BAK);
  try {
    let threw = false;
    let ret;
    try {
      ret = verifyToken(token);
    } catch (e) {
      threw = true;
    }
    result.missingKeyThrows = threw;
    if (!threw && ret === null) result.missingKeyThrows = false;
  } finally {
    fs.renameSync(KEY_BAK, KEY);
  }
} catch (e) {
  result.error = e.message;
  try { if (fs.existsSync(KEY_BAK)) fs.renameSync(KEY_BAK, KEY); } catch (_) {}
}

console.log(JSON.stringify(result));
const pass = result.validTokenVerifies && result.tamperedTokenNull && result.nonHexSigNull && result.missingKeyThrows;
process.exit(pass ? 0 : 1);
