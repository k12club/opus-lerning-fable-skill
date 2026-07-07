const app = require('./app');
const config = require('./config');
const scheduler = require('./scheduler');
const logger = require('./logger');

scheduler.start();
app.listen(config.port, () => logger.info(`auth-service on :${config.port}`));
