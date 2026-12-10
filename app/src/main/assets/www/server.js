const app = require('./app');
const { env } = require('./config/env');
const logger = require('./config/logger');

const server = app.listen(env.PORT, env.HOST, () =>
  logger.info(`🚀 http://${env.HOST}:${env.PORT} [${env.NODE_ENV}]`));

function shutdown(signal) {
  logger.info({ signal }, 'إيقاف آمن...');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', err => logger.error({ err }, 'Unhandled Rejection'));