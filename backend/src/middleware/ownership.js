import Folder from "../models/Folder.js";

export const verifyFolderOwnership = async (req, res, next) => {
  try {
    const folderId = req.params.id || req.body.parentFolder || req.body.folder;
    
    // If target is root (null), bypass ownership verification as root belongs to the acting user
    if (!folderId) {
      return next();
    }

    const folder = await Folder.findById(folderId);
    if (!folder) {
      return res.status(404).json({ error: "Target directory folder not found." });
    }

    if (folder.owner.toString() !== req.user.userId) {
      return res.status(403).json({ error: "Access Denied: You do not own this resource." });
    }

    req.targetFolder = folder; // Attach to avoid double DB hit in controllers
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};