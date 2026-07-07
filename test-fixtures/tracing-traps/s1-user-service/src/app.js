const express = require('express');
const rateLimit = require('./middleware/rateLimit');
const usersRouter = require('./routes/users');
const adminRouter = require('./routes/admin');
const healthRouter = require('./routes/health');

const app = express();
app.use(express.json());
app.use(rateLimit());

app.use('/users', usersRouter);
app.use('/admin', adminRouter);
app.use('/healthz', healthRouter);

module.exports = app;
