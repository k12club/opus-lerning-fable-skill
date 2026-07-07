# user-service API

## POST /users

Create a user. Request bodies are validated per-field before reaching
handlers (see `src/middleware/validate.js`).

Body: `{ "email": "...", "name": "..." }` -> `201 { id, email, name }`

## GET /users/:id

`200 { id, email, name }` or `404`.

## GET /users?limit=N

List users, max 200.

## Admin

`POST /admin/users/:id/deactivate`, `GET /admin/export` — require bearer token.
