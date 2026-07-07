# auth-service

Login and session handling.

## Background jobs

- email digest — every 15 minutes
- session cleanup — hourly, purges expired rows from `sessions`

## Running

```
npm start
```
