require('./config/env');
const app = require('./app');
const { port } = require('./config/env');
const { connectToDatabase } = require('./config/db');

if (require.main === module) {
  connectToDatabase()
    .then(() => {
      console.log('Connected to MongoDB');
    })
    .catch((err) => {
      console.warn('MongoDB initial connection warning:', err.message);
    })
    .finally(() => {
      app.listen(port, () => {
        console.log(`FixMate server running on http://localhost:${port}`);
      });
    });
}

module.exports = app;
