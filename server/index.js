require('dotenv').config();
const app = require('./app');
const { ensureDatabase } = require('./db');

const port = Number(process.env.API_PORT || 4000);

ensureDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`Sangam API listening on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('Database startup failed:', error.message);
    process.exit(1);
  });
