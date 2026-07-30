import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import folderRouter from './routes/folders.js';
import fileRouter from './routes/files.js';
import uploadRouter from './routes/upload.js';
import shareRouter from "./routes/share.js";
import activityLogsRouter from "./routes/activityLogs.js";
import monitoringRouter from "./routes/monitoring.js";
import requestLogger from './middleware/requestLogger.js';
import startupValidation from './utils/startupValidation.js';
import logger from './utils/pinoLogger.js';
import appConfig from './config/appConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables FIRST
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

// Attach structured request logger early
app.use(requestLogger);

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/folders", folderRouter);
app.use("/api/files", fileRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/share", shareRouter);
app.use("/api/activity", activityLogsRouter);
app.use("/api/storage", monitoringRouter);


// Base health check route
app.get("/", (req, res) => {
  res.status(200).json({ message: "Auth API is running smoothly!" });
});

// Expose lightweight public health endpoint for orchestration (no auth)
import monitoringController from './controllers/monitoringController.js';
app.get('/health', monitoringController.getHealth);

// Start sequence with validation -> db connect -> listen
(async () => {
  try {
    await startupValidation.runChecks();

    await connectDB();

    const PORT = appConfig.PORT || process.env.PORT || 5000;
    app.listen(PORT, () => {
      logger.info({ event: 'server.started', port: PORT, env: appConfig.NODE_ENV }, `Server running in ${appConfig.NODE_ENV} mode on port ${PORT}`);
    });
  } catch (err) {
    logger.error({ event: 'server.start_failed', err: err.message }, 'Startup failed, exiting');
    // Graceful shutdown
    process.exit(1);
  }
})();
