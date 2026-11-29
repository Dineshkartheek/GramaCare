'use strict';

const app = require('./app');
const config = require('./config');
const db = require('./db');

// Opening the DB module above also applies the schema on first run.
const server = app.listen(config.port, () => {
  console.log(`\n  GramaCare API ready`);
  console.log(`  http://localhost:${config.port}`);
  console.log(`  Database: ${config.dbPath}`);
  console.log(`  Health:   http://localhost:${config.port}/health\n`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
