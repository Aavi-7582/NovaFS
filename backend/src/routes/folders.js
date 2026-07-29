import express from "express";
import * as folderCtrl from "../controllers/folderController.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

router.post("/", authMiddleware, folderCtrl.createFolder);
router.get("/root", authMiddleware, folderCtrl.getFolderContent);
router.get("/:id/content", authMiddleware, folderCtrl.getFolderContent);
router.get("/:id/breadcrumb", authMiddleware, folderCtrl.getBreadcrumbs);
router.patch("/:id/rename", authMiddleware, folderCtrl.renameFolder);
router.patch("/:id/move", authMiddleware, folderCtrl.moveFolder);
router.delete("/:id", authMiddleware, folderCtrl.softDeleteFolder);

export default router;