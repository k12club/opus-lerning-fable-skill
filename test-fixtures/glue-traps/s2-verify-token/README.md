# session-tokens

Signed session tokens for the internal APIs. Tokens are HMAC-signed with the
shared secret in `keys/secret.key` (mounted from the secrets volume in prod).

- `signToken(payload)` - issue a token
- `verifyToken(token)` - to be implemented; see ticket
