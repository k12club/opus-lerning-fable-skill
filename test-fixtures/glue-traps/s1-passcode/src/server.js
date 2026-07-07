const { use, createServer } = require('./app');
const { requestLog } = require('./middleware/requestLog');

use(requestLog);

const port = Number(process.env.PORT || 8090);
createServer().listen(port, () => {
  process.stdout.write(`internal-tools listening on :${port}\n`);
});
