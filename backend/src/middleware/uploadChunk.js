import multer from "multer";

// Intercept file fragments in-memory before custom index sorting writes to disk
const uploadChunk = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // Safe 10MB individual upper bound cap
});

export default uploadChunk;
