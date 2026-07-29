// src/controllers/shareController.js
import crypto from "crypto";
import User from "../models/User.js";
import File from "../models/File.js";
import FileShare from "../models/FileShare.js";

// --- STEP 14: USER REGISTRY EXPLORER SEARCH ENGINES ---
export const findUsersByEmail = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.json([]);

    // Find registered users matching the case-insensitive email keyword string
    const discoveredUsers = await User.find({
      email: { $regex: query, $options: "i" },
      _id: { $ne: req.user.userId && req.user.id } // Exclude the requesting user
    }).select("_id name email");

    res.json(discoveredUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// --- STEP 3 & 4: SHARE PRIVATELY ---
export const shareFileWithPeer = async (req, res) => {
  try {
    const { fileId, targetUserId, permission } = req.body;
    const currentUserId = req.user.userId || req.user.id;

    const file = await File.findOne({ _id: fileId, owner: currentUserId });
    if (!file) return res.status(403).json({ error: "Ownership Violation: Only the original file owner can generate share keys." });

    // Step 4: Prevent duplicate active sharing configurations
    const duplicateCheck = await FileShare.findOne({
      file: fileId,
      sharedWith: targetUserId,
      isActive: true
    });
    if (duplicateCheck) return res.status(400).json({ error: "Conflict Exception: Access permissions already exist for this user node." });

    const shareInstance = await FileShare.create({
      file: fileId,
      sharedBy: currentUserId,
      sharedWith: targetUserId,
      permission
    });

    res.status(201).json({ message: "Share keys dispatched successfully.", shareInstance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// --- STEP 5: SHARED WITH ME INBOUND FEED ---
export const getSharedWithMeFeed = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;

    const shares = await FileShare.find({ sharedWith: userId, isActive: true })
      .populate({ path: "file", match: { isDeleted: false } })
      .populate("sharedBy", "name email");

    // Filter out rows pointing to soft-deleted base records
    const verifiedActiveShares = shares.filter(item => item.file !== null);
    res.json(verifiedActiveShares);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// --- STEP 6: FILES I HAVE SHARED HUB ---
export const getMySharedFilesRecords = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;

    const sharesCreatedByMe = await FileShare.find({ sharedBy: userId, isActive: true })
      .populate({ path: "file", match: { isDeleted: false } })
      .populate("sharedWith", "name email");

    res.json(sharesCreatedByMe.filter(item => item.file !== null));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// --- STEP 13: SOFT ACCESS REVOCATION ---
export const revokeSharingAccess = async (req, res) => {
  try {
    const { shareId } = req.params;
    const userId = req.user.userId || req.user.id;

    // Verify requesting node owns the transaction pipeline before mutator actions
    const share = await FileShare.findOne({ _id: shareId, sharedBy: userId });
    if (!share) return res.status(403).json({ error: "Action Rejected: You do not possess structural ownership permissions over this key tracker." });

    share.isActive = false; // Soft revoke preserves system telemetry audit tracks
    await share.save();

    res.json({ message: "Share permission authorization revoked smoothly." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};