const app = require('./app');
const config = require('./config');
const createTables = require('./db/createTables');

createTables()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`API running on http://localhost:${config.port}`);
    });
  })
  .catch((err) => {
    console.error('API startup failed:', err.message);
    process.exitCode = 1;
  });
