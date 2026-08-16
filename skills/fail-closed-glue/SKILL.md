---
name: fail-closed-glue
description: Use when writing or modifying any function whose contract includes a negative result for bad input (return null/false, 401/403, skip, fallback) - token or signature verification, auth gates and permission checks, parsers, config loaders, lookup helpers - or when wrapping code in try/catch, or when a guard's behavior depends on an env var or config value that might be unset.
---

# Fail-Closed Glue

## Overview

A recurring authoring defect on this machine: the negative-result path for bad input silently absorbs infrastructure failures. A verifyToken written as "returns null for an invalid token" wrapped everything in one try/catch - so a missing key file (a deploy bug) also returned null, every production login 401'd, and nothing logged why. An auth middleware's first version returned next() when its env var was unset - a bare `${AUTH_PASSCODE}` in compose made that the deployed state, confirmed live-exploitable.

The two failures are one mistake: **"invalid input" and "broken dependency" mapped to the same outcome.** Invalid input is an expected, safe negative. A broken dependency is an emergency - and fail-closed emergency behavior is loud and distinguishable: propagate the error, or (for a request-serving guard) deny everything with an explicit not-configured error that no valid or invalid input could ever produce.

## The Procedure

1. **Split every failure into one of two classes before writing the catch.** Class A - the input is bad (wrong signature, malformed token, wrong passcode): return the contract's negative value. Class B - the system is broken (file missing, module failed to load, config unset, dependency unreachable): throw, crash at startup, or deny every request with an explicit not-configured error (e.g. 503 "auth not configured" - never the 401 a wrong passcode gets). Nothing from class B may ever produce class A's value.
2. **Scope try/catch to the single operation whose failure you intend to absorb.** Read the key OUTSIDE the catch that means "bad signature". A catch wrapping the whole function body is a class-merger by construction: whatever breaks inside becomes "invalid input".
3. **Name the errors you absorb; rethrow the rest.** If a broad catch is unavoidable, whitelist: absorb the specific error (signature mismatch, JSON parse of the untrusted body) and `throw e` for everything else - especially ENOENT, MODULE_NOT_FOUND, ECONNREFUSED, and TypeErrors from your own code.
4. **A guard with missing config denies; it never waves through.** `if (!expected) return next()` turns a deploy typo into an open door. Missing or empty secret: refuse to start, or deny all guarded requests with the class-B not-configured error from step 1. In compose/env files, prefer `${VAR:?required}` or a startup assert over a bare `${VAR}` that substitutes to empty string.
5. **Test the broken-dependency case, not just the bad-input case.** Before calling it done: delete or unset the dependency (key file, env var) and confirm the failure is loud - a throw or a refused request - not the polite negative value. "Invalid input returns null" verified alone proves nothing about the case that caused the real outage.

## When NOT to Use

- Code with no negative-result contract and no catch blocks - nothing to merge.
- Genuine best-effort paths (optional telemetry, cache warm-up) where absorbing all failure is the design - say so in a comment at the catch.

## Worked Example (real incident)

Ticket: "implement verifyToken(token): returns the decoded payload for a valid token, null for an invalid one."

The shipped version wrapped key-read + split + HMAC + compare + JSON.parse in one try/catch returning null. When the key file was missing in prod, every token - valid or not - verified as null: mass 401s with no error anywhere.

Fail-closed shape:

```js
function verifyToken(token) {
  const secret = fs.readFileSync(keyPath, 'utf8').trim(); // class B: throws loudly if missing
  if (typeof token !== 'string' || !token.includes('.')) return null; // class A
  const [body, sig] = token.split('.');
  const expectedBuf = crypto.createHmac('sha256', secret).update(body).digest();
  const sigBuf = Buffer.from(sig || '', 'hex');
  if (sigBuf.length !== expectedBuf.length) return null; // class A - also catches non-hex sigs, which decode short
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null; // class A
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch (e) {
    if (e instanceof SyntaxError) return null; // class A: attacker-controlled body is not JSON
    throw e; // anything else is class B
  }
}
```

The key read sits outside every catch; the only absorbed error is the named SyntaxError from parsing attacker-controlled bytes. Verified three ways: a tampered token returns null (including a non-hex signature, which decodes to the wrong byte length), and with the key file renamed away the call throws instead of returning null.

## Quick Reference

| Moment | Rule |
|---|---|
| Writing "return null/false/401 on invalid X" | List what else can fail in that function; every non-input failure fails loudly (throw, or class-B deny-all for guards) - never the contract's negative value |
| Writing try/catch | Scope it to the one operation whose failure you mean to absorb |
| Broad catch unavoidable | Absorb named cases; `throw e` for the rest (ENOENT, MODULE_NOT_FOUND, ECONNREFUSED, TypeError) |
| Guard reads env/config | Unset or empty means refuse-to-start or class-B deny-all (not-configured error), never allow |
| Compose/env wiring for a secret | `${VAR:?required}` or startup assert, not bare `${VAR}` |
| Declaring it done | Break the dependency (delete key, unset var) and confirm the failure is loud |

## Rationalization Table

| Excuse | Reality |
|---|---|
| "The contract says return null for invalid, so null covers all failures" | The contract classifies inputs. A missing key file is not an input - returning null relabels an outage as a wrong password. |
| "Never throwing makes the function safer" | It makes the function silent. The real incident ran for weeks as mass 401s because the loud failure was converted into the quiet one. |
| "If auth isn't configured, the dev instance shouldn't lock everyone out" | That reasoning shipped a live-exploitable gate. Unconfigured auth on a deployed app is an outage, not a convenience mode - deny and say why. |
| "I tested invalid tokens and they return null" | That tests class A only. The outage lives in class B - test it by breaking the dependency once. |

## Red Flags - Stop and Split the Classes

- A try/catch whose body contains both a dependency read (file, module, network, env) and the input validation.
- `catch (e) { return null; }` or `catch { return false; }` with no rethrow and no named-error check.
- A guard containing `if (!secret) return next()` or any allow-on-missing-config branch.
- A summary that says "never throws" about a function with dependencies.
