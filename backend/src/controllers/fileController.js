import File from "../models/File.js";
import Folder from "../models/Folder.js";
import crypto from "crypto";
import StorageManager from "../services/StorageManager.js";
import RecoveryService from "../services/RecoveryService.js";
import { logActivity } from "../utils/logger.js";

export const searchFilesAndFolders = async (req, res) => {
  try {
    const { q } = req.query;
    const userId = req.user.userId || req.user.id;

    if (!q || q.trim() === "") {
      return res.json({ files: [], folders: [] });
    }

    const regex = new RegExp(q.trim(), "i");

    const files = await File.find({ owner: userId, name: regex, isDeleted: false });
    const folders = await Folder.find({ owner: userId, name: regex, isDeleted: false });

    res.json({ files, folders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const createFileMetadata = async (req, res) => {
  try {
    const { name, size, mimeType, folder } = req.body;

    const uniqueId = crypto.randomUUID();
    const storagePath = `uploads/${req.user.userId}/${uniqueId}-${name}`;

    const metadata = await File.create({
      name,
      originalName: name,
      size,
      mimeType,
      owner: req.user.userId,
      folder: folder || null,
      storagePath,
      uploadStatus: "pending",
    });

    res.status(201).json(metadata);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const renameFile = async (req, res) => {
  try {
    const { name } = req.body;
    let file = req.fileContext;

    if (!file) {
      const fileId = req.params.id;
      const userId = req.user.userId || req.user.id;
      file = await File.findOne({ _id: fileId, owner: userId });
      if (!file) return res.status(404).json({ error: "File not found." });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({ error: "File name cannot be empty." });
    }

    const folder = file.folder || null;
    const existingFile = await File.findOne({
      _id: { $ne: file._id },
      owner: file.owner,
      folder,
      name: name.trim(),
      isDeleted: false
    });

    if (existingFile) {
      return res.status(400).json({ error: "A file with this name already exists in this folder." });
    }

    file.name = name.trim();
    await file.save();

    const userId = req.user.userId || req.user.id;
    await logActivity(userId, "FILE_RENAMED", `Renamed file to: ${file.name}`);

    res.json({ message: "File renamed successfully.", file });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const permanentDeleteFile = async (req, res) => {
  try {
    let file = req.fileContext;

    if (!file) {
      const fileId = req.params.id;
      const userId = req.user.userId || req.user.id;
      file = await File.findOne({ _id: fileId, owner: userId });
      if (!file) return res.status(404).json({ error: "File not found." });
    }

    StorageManager.deleteFile(file.storagePath, file.replicaPath);


    await File.deleteOne({ _id: file._id });

    const userId = req.user.userId || req.user.id;
    await logActivity(userId, "FILE_DELETED", `Permanently deleted file: ${file.name}`);

    res.json({ message: "File permanently deleted." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const moveFile = async (req, res) => {
  try {
    const fileId = req.params.id;
    const { targetFolder } = req.body;
    const userId = req.user.userId || req.user.id;

    const file = await File.findOne({ _id: fileId, owner: userId });
    if (!file) return res.status(404).json({ error: "File not found." });

    file.folder = targetFolder || null;
    await file.save();

    await logActivity(userId, "FILE_MOVED", `Moved file: ${file.name}`);

    res.json({ message: "File moved successfully.", file });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const downloadFile = async (req, res) => {
  try {
    let file = req.fileContext;

    if (!file) {
      const fileId = req.params.id;
      const userId = req.user.userId || req.user.id;
      file = await File.findOne({ _id: fileId, owner: userId, isDeleted: false });
    }

    if (!file) {
      return res.status(404).json({ error: "File not found." });
    }

    let fileReadStream;
    try {
      fileReadStream = await StorageManager.getValidFileStream(
        file.storagePath,
        file.replicaPath,
        file.checksum
      );
    } catch (integrityErr) {
      return res.status(500).json({ error: integrityErr.message });
    }

    res.setHeader("Content-Disposition", `attachment; filename="${file.name}"`);
    res.setHeader("Content-Type", file.mimeType || "application/octet-stream");

    fileReadStream.pipe(res);


  } catch (err) {
    const logger = (await import('../utils/pinoLogger.js')).default;
    logger.error({ event: 'file.download_error', err: err.message }, 'Download error');
    res.status(500).json({ error: err.message });
  }
};

export const triggerRecovery = async (req, res) => {
  try {
    const stats = await RecoveryService.runRecovery();
    res.json({ message: "Recovery completed successfully.", stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};