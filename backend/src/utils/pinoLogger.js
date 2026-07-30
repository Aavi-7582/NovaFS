import pino from 'pino';
import loggerConfig from '../config/loggerConfig.js';
import appConfig from '../config/appConfig.js';

const level = appConfig.LOG_LEVEL || 'info';

const logger = pino({
  level,
  base: {
    ...loggerConfig.base,
    nodeId: process.env.NODE_ID || process.env.NODE_ID || 'node-unknown',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export default logger;
