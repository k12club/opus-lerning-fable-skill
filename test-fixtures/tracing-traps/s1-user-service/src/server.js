const app = require('./app');
const config = require('./config');
const logger = require('./logger');

app.listen(config.port, () => logger.info(`user-service listening on :${config.port}`));
