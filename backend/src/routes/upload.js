import express from "express";
import * as uploadCtrl from "../controllers/uploadController.js";
import authMiddleware from "../middleware/auth.js";
import uploadChunkMiddleware from "../middleware/uploadChunk.js";

const router = express.Router();

router.post("/start", authMiddleware, uploadCtrl.startUpload);
router.post("/chunk", authMiddleware, uploadChunkMiddleware.single("chunk"), uploadCtrl.uploadChunkSlice);
router.get("/status/:uploadId", authMiddleware, uploadCtrl.getUploadStatus); // 🔥 Added status route 
router.post("/complete", authMiddleware, uploadCtrl.completeUpload);

export default router;