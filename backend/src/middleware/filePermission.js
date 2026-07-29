// src/middleware/filePermission.js
import File from "../models/File.js";
import FileShare from "../models/FileShare.js";

export const verifyFileAccess = (requiredPermissionLevel = "view") => {
  return async (req, res, next) => {
    try {
      const fileId = req.params.id || req.body.fileId;
      const userId = req.user.userId || req.user.id;

      if (!fileId) return res.status(400).json({ error: "Target operational file verification ID is missing." });

      const file = await File.findOne({ _id: fileId, isDeleted: false });
      if (!file) return res.status(404).json({ error: "Target file entity not found on disk storage records." });

      // Condition A: If requesting node user is the absolute owner, skip share calculations
      if (file.owner.toString() === userId.toString()) {
        req.fileContext = file;
        req.userPermissionRole = "owner";
        return next();
      }

      // Block delete operation if user is not the owner
      if (requiredPermissionLevel === "delete") {
        return res.status(403).json({ error: "Access Denied: Absolute ownership is required for deletion." });
      }

      // Condition B: Fall back to evaluate active permission assignments
      const activeShareRecord = await FileShare.findOne({
        file: fileId,
        sharedWith: userId,
        isActive: true
      });

      if (!activeShareRecord) {
        return res.status(403).json({ error: "Access Denied: You do not possess valid keys for this object resource node." });
      }

      // Block mutating write operations (Edit paths) if the user only has View keys
      if (requiredPermissionLevel === "edit" && activeShareRecord.permission === "view") {
        return res.status(403).json({ error: "Permission Level Conflict: This action demands elevated write privileges." });
      }

      req.fileContext = file;
      req.userPermissionRole = activeShareRecord.permission; // Inject permissions context down the request stack
      next();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };
};