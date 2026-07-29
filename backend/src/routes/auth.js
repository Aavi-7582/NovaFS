// src/routes/auth.js
import express from "express";
import { register, login, refresh, logout,getProfile } from "../controllers/authController.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

// Public Authentication Routes
router.post("/register", register);
router.post("/login", login);

// Token & Session Management Routes
router.post("/refresh", refresh);
router.post("/logout", logout);

// Protected Profile Route (Requires Access Token)
router.get("/profile", authMiddleware, getProfile);

export default router;