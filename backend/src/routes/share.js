// src/routes/share.js
import express from "express";
import * as shareCtrl from "../controllers/shareController.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

router.get("/search-users", authMiddleware, shareCtrl.findUsersByEmail); // Search targets
router.post("/file", authMiddleware, shareCtrl.shareFileWithPeer); // Share file privately
router.get("/shared-with-me", authMiddleware, shareCtrl.getSharedWithMeFeed); // Inbound feed
router.get("/my-shared-assets", authMiddleware, shareCtrl.getMySharedFilesRecords); // Outbound dashboard
router.delete("/revoke/:shareId", authMiddleware, shareCtrl.revokeSharingAccess); // Revoke shared keys

export default router;