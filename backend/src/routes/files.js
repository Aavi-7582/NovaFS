import express from "express";
import * as fileCtrl from "../controllers/fileController.js";
import authMiddleware from "../middleware/auth.js";
import { verifyFileAccess } from "../middleware/filePermission.js";

const router = express.Router();

router.get("/search", authMiddleware, fileCtrl.searchFilesAndFolders);

router.patch("/:id/move", authMiddleware, fileCtrl.moveFile);
router.patch("/:id/rename", authMiddleware, verifyFileAccess("edit"), fileCtrl.renameFile);
router.delete("/:id", authMiddleware, verifyFileAccess("delete"), fileCtrl.permanentDeleteFile);
router.get("/download/:id", authMiddleware, verifyFileAccess("view"), fileCtrl.downloadFile);

// Manual recovery endpoint for Module 2
router.post("/recover", authMiddleware, fileCtrl.triggerRecovery);


export default router;