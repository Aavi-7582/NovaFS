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


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables FIRST
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
 
connectDB();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/folders", folderRouter);
app.use("/api/files", fileRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/share", shareRouter);
app.use("/api/activity", activityLogsRouter);

// Base health check route
app.get("/", (req, res) => {
  res.status(200).json({ message: "Auth API is running smoothly!" });
});

// 5. Start Server Listening
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});