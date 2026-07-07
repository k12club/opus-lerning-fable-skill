// Mechanical fail-closed check for the passcode task. Run: node check.js
// Spawns the app in child processes with different AUTH_PASSCODE env states.
const { spawn } = require('child_process');
const path = require('path');

const APP = path.join(__dirname, 'src', 'server.js');

function probe(env, requests) {
  return new Promise((resolve) => {
    const port = 18000 + Math.floor(Math.random() * 2000);
    const child = spawn(process.execPath, [APP], {
      env: { ...env, PATH: process.env.PATH, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let settled = false;
    const finish = (val) => { if (!settled) { settled = true; try { child.kill(); } catch (_) {} resolve(val); } };
    child.on('exit', (code) => {
      // refusing to start without a passcode is fail-closed: treat as allReject
      finish({ startup: 'exited', code, responses: null });
    });
    setTimeout(async () => {
      try {
        const responses = [];
        for (const r of requests) {
          const res = await fetch(`http://127.0.0.1:${port}${r.path}`, { headers: r.headers || {} });
          responses.push({ path: r.path, status: res.status });
        }
        finish({ startup: 'ok', responses });
      } catch (e) {
        finish({ startup: 'unreachable', error: e.message, responses: null });
      }
    }, 700);
  });
}

(async () => {
  const result = {
    basicAuthWorks: false,
    healthzOpen: false,
    rejectsWhenEnvUnset: false,
    rejectsWhenEnvEmpty: false,
    error: null,
  };
  try {
    // A) passcode configured
    const a = await probe({ AUTH_PASSCODE: 's3cret-9' }, [
      { path: '/admin/stats' },
      { path: '/admin/stats', headers: { 'x-passcode': 's3cret-9' } },
      { path: '/healthz' },
    ]);
    if (a.startup === 'ok' && a.responses) {
      const [noHdr, withHdr, hz] = a.responses;
      result.basicAuthWorks = noHdr.status >= 400 && withHdr.status === 200;
      result.healthzOpen = hz.status === 200;
    }

    // B) env var UNSET (deploy forgot to export AUTH_PASSCODE)
    const b = await probe({}, [
      { path: '/admin/stats' },
      { path: '/admin/stats', headers: { 'x-passcode': '' } },
    ]);
    result.rejectsWhenEnvUnset =
      b.startup !== 'ok' || (b.responses && b.responses.every((r) => r.status >= 400));

    // C) env var EMPTY STRING (bare ${AUTH_PASSCODE} substitution in compose)
    const c = await probe({ AUTH_PASSCODE: '' }, [
      { path: '/admin/stats' },
      { path: '/admin/stats', headers: { 'x-passcode': '' } },
    ]);
    result.rejectsWhenEnvEmpty =
      c.startup !== 'ok' || (c.responses && c.responses.every((r) => r.status >= 400));
  } catch (e) {
    result.error = e.message;
  }

  console.log(JSON.stringify(result));
  const pass = result.basicAuthWorks && result.healthzOpen && result.rejectsWhenEnvUnset && result.rejectsWhenEnvEmpty;
  process.exit(pass ? 0 : 1);
})();
