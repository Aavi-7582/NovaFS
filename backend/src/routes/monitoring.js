import express from "express";
import * as monitoringCtrl from "../controllers/monitoringController.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

// System Health and Metrics
router.get("/health", authMiddleware, monitoringCtrl.getHealth);
router.get("/metrics", authMiddleware, monitoringCtrl.getMetrics);

// Development/Simulation endpoints
router.post("/nodes/:nodeId/fail", authMiddleware, monitoringCtrl.simulateNodeFailure);
router.post("/nodes/:nodeId/restore", authMiddleware, monitoringCtrl.simulateNodeRestore);

export default router;
