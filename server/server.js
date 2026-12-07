const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

const startServer = async () => {
  await connectDB();

  app.listen(env.port, () => {
    console.log(`Codivia API running on port ${env.port} (${env.nodeEnv})`);
    console.log(`Health check: http://localhost:${env.port}${env.apiPrefix}/health`);
  });
};

startServer();

module.exports = app;
