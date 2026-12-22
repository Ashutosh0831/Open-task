const { client } = require('./index');
const createTables = require('./createTables');

createTables()
  .then(() => console.log('MongoDB indexes are ready'))
  .catch((err) => {
    console.error('Database setup failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => client.close());
