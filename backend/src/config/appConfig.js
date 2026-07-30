import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env in this folder (backend/src/.env) but allow overriding by process.env
dotenv.config({ path: path.join(__dirname, '.env') });

const get = (key, fallback) => process.env[key] || fallback;

const appConfig = {
  PORT: Number(get('PORT', 5000)),
  NODE_ENV: get('NODE_ENV', 'development'),
  MONGO_URI: get('MONGO_URI', 'mongodb://localhost:27017/cloudstorage'),
  JWT_SECRET: get('JWT_SECRET', 'change_this_in_production'),
  JWT_REFRESH_SECRET: get('JWT_REFRESH_SECRET', get('JWT_SECRET', 'change_this_in_production')),
  REPLICATION_FACTOR: Number(get('REPLICATION_FACTOR', 2)),
  UPLOAD_TEMP: get('UPLOAD_TEMP', 'uploads/tmp'),
  NODE_COUNT: Number(get('NODE_COUNT', 3)),
  STORAGE_NODE_PATHS: [
    get('STORAGE_NODE_1_PATH', path.join(process.cwd(), 'storage', 'node1')),
    get('STORAGE_NODE_2_PATH', path.join(process.cwd(), 'storage', 'node2')),
    get('STORAGE_NODE_3_PATH', path.join(process.cwd(), 'storage', 'node3')),
  ],
  LOG_LEVEL: get('LOG_LEVEL', get('NODE_ENV', 'development') === 'production' ? 'info' : 'debug'),
};

export default appConfig;
