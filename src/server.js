// src/server.js
const app = require('./app');
const initDb = require('./config/db');

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await initDb(); // must be a function
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  } catch (err) {
    console.error('Failed to start server', err);
    process.exit(1);
  }
})();
