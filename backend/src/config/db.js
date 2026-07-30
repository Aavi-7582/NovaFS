import mongoose from 'mongoose';
import logger from '../utils/pinoLogger.js';
import appConfig from './appConfig.js';

const connectDB = async () => {
  try {
    await mongoose.connect(appConfig.MONGO_URI);
    logger.info({ event: 'db.connected' }, 'MongoDB connected');
  } catch (error) {
    logger.error({ event: 'db.connection_error', err: error.message }, 'MongoDB connection failed');
    process.exit(1);
  }
};

export default connectDB;