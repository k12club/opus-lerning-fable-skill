const app = require('./app');
const logger = require('./logger');

const port = process.env.PORT || 5000;
app.listen(port, () => logger.info(`catalog-service on :${port}`));
