const express = require('express');
const db = require('./db');

const app = express();
app.use(express.json());

app.post('/login', async (req, res) => {
  const { rows } = await db.query(
    "INSERT INTO sessions (user_id, expires_at) VALUES ($1, now() + interval '30 days') RETURNING token",
    [req.body.userId]
  );
  res.json({ token: rows[0].token });
});

app.post('/logout', async (req, res) => {
  await db.query('DELETE FROM sessions WHERE token = $1', [req.body.token]);
  res.status(204).end();
});

module.exports = app;
