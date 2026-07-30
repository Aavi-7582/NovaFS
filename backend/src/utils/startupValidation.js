import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import logger from './pinoLogger.js';
import appConfig from '../config/appConfig.js';
import storageConfig from '../config/storageConfig.js';

const validateEnv = () => {
  const required = ['MONGO_URI', 'JWT_SECRET'];
  const missing = required.filter(k => !process.env[k] && !appConfig[k]);
  if (missing.length) {
    logger.error({ event: 'startup.validation.missing_env', missing }, 'Required environment variables missing');
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

const validateStorageNodes = () => {
  const nodes = storageConfig && storageConfig.storageNodes ? storageConfig.storageNodes : [];
  nodes.forEach(node => {
    try {
      if (!fs.existsSync(node.path)) {
        fs.mkdirSync(node.path, { recursive: true });
        logger.info({ event: 'startup.storage.created', node: node.id, path: node.path }, `Created storage node directory ${node.path}`);
      } else {
        logger.info({ event: 'startup.storage.exists', node: node.id, path: node.path }, `Storage node exists: ${node.path}`);
      }
    } catch (err) {
      logger.error({ event: 'startup.storage.error', node: node.id, err: err.message }, `Failed to ensure storage node ${node.path}`);
      throw err;
    }
  });
};

const validateMongoConnectivity = async () => {
  try {
    const uri = appConfig.MONGO_URI;
    if (!uri) {
      logger.error({ event: 'startup.mongo.no_uri' }, 'No MongoDB URI configured');
      throw new Error('MongoDB URI not configured');
    }

    // Try a short-lived connection to verify connectivity without replacing app-level connection
    const conn = await mongoose.createConnection(uri, { connectTimeoutMS: 5000, serverSelectionTimeoutMS: 5000 }).asPromise();
    await conn.close();
    logger.info({ event: 'startup.mongo.ok' }, 'MongoDB connectivity validated');
  } catch (err) {
    logger.error({ event: 'startup.mongo.error', err: err.message }, 'Failed to connect to MongoDB');
    throw err;
  }
};

const runChecks = async () => {
  try {
    logger.info({ event: 'startup.validation.start' }, 'Running startup validation checks');
    validateEnv();
    validateStorageNodes();
    await validateMongoConnectivity();
    logger.info({ event: 'startup.validation.complete' }, 'Startup validation passed');
    return true;
  } catch (err) {
    logger.error({ event: 'startup.validation.failed', err: err.message }, 'Startup validation failed');
    throw err;
  }
};

export default { runChecks };
