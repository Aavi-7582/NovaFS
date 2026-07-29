import Folder from "../models/Folder.js";
import File from "../models/File.js";
import { logActivity } from "../utils/logger.js";

export const getFolderContent = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const targetFolderId = req.params.id === "root" || !req.params.id ? null : req.params.id;

    const folders = await Folder.find({
      owner: userId,
      parentFolder: targetFolderId,
      isDeleted: false
    });

    const files = await File.find({
      owner: userId,
      folder: targetFolderId,
      isDeleted: false
    });

    res.json({
      currentFolderId: targetFolderId,
      folders,
      files
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const createFolder = async (req, res) => {
  try {
    const { name, parentFolder } = req.body;
    const userId = req.user.userId || req.user.id;

    const exists = await Folder.findOne({
      owner: userId,
      parentFolder: parentFolder || null,
      name,
      isDeleted: false
    });
    if (exists) return res.status(400).json({ error: "A folder with this name already exists here." });

    let computedPath = `/${name}`;

    if (parentFolder) {
      const parent = await Folder.findOne({ _id: parentFolder, owner: userId });
      if (!parent) return res.status(404).json({ error: "Parent folder not found." });
      computedPath = `${parent.path}/${name}`;
    }

    const newFolder = await Folder.create({
      name,
      owner: userId,
      parentFolder: parentFolder || null,
      path: computedPath
    });

    await logActivity(userId, "FOLDER_CREATED", `Created folder: ${name}`);

    res.status(201).json(newFolder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const renameFolder = async (req, res) => {
  try {
    const { name } = req.body;
    const folderId = req.params.id;
    const userId = req.user.userId || req.user.id;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Folder name cannot be empty." });
    }

    const folder = await Folder.findOne({ _id: folderId, owner: userId });
    if (!folder) return res.status(404).json({ error: "Folder not found." });

    const parentId = folder.parentFolder;
    const existingFolder = await Folder.findOne({
      _id: { $ne: folderId },
      owner: userId,
      parentFolder: parentId,
      name: name.trim(),
      isDeleted: false
    });

    if (existingFolder) {
      return res.status(400).json({ error: "A folder with this name already exists at this location." });
    }

    const oldPath = folder.path;
    folder.name = name.trim();
    folder.path = parentId ? `${folder.path.substring(0, folder.path.lastIndexOf('/'))}/${name.trim()}` : `/${name.trim()}`;
    await folder.save();

    await updateChildPathsRecursive(oldPath, folder.path, userId);

    await logActivity(userId, "FOLDER_RENAMED", `Renamed folder to: ${folder.name}`);

    res.json({ message: "Folder renamed successfully.", folder });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

async function updateChildPathsRecursive(oldParentPath, newParentPath, userId) {
  const children = await Folder.find({
    owner: userId,
    path: new RegExp(`^${oldParentPath}/`)
  });

  for (let child of children) {
    child.path = child.path.replace(oldParentPath, newParentPath);
    await child.save();
  }
}

export const moveFolder = async (req, res) => {
  try {
    const folderId = req.params.id;
    const { targetFolder } = req.body;
    const userId = req.user.userId || req.user.id;

    if (folderId === targetFolder) {
      return res.status(400).json({ error: "Cannot move a folder to itself." });
    }

    const folderToMove = await Folder.findOne({ _id: folderId, owner: userId });
    if (!folderToMove) return res.status(404).json({ error: "Folder not found." });

    if (targetFolder) {
      let currentAncestorId = targetFolder;
      while (currentAncestorId) {
        if (currentAncestorId === folderId) {
          return res.status(400).json({ error: "Cannot move a folder into its own subtree." });
        }
        const nextParent = await Folder.findById(currentAncestorId);
        currentAncestorId = nextParent ? nextParent.parentFolder : null;
      }
    }

    let newParentPath = "";
    if (targetFolder) {
      const targetDir = await Folder.findOne({ _id: targetFolder, owner: userId });
      if (!targetDir) return res.status(404).json({ error: "Target folder not found." });
      newParentPath = targetDir.path;
    }

    const originalPathPattern = folderToMove.path;
    folderToMove.parentFolder = targetFolder || null;
    folderToMove.path = `${newParentPath}/${folderToMove.name}`;
    await folderToMove.save();

    await updateChildPathsRecursive(originalPathPattern, folderToMove.path, userId);

    await logActivity(userId, "FOLDER_MOVED", `Moved folder: ${folderToMove.name}`);

    res.json({ message: "Folder moved successfully.", folder: folderToMove });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getBreadcrumbs = async (req, res) => {
  try {
    const folderId = req.params.id;
    const userId = req.user.userId || req.user.id;
    const breadcrumbs = [];

    let currentFolderId = folderId;

    while (currentFolderId) {
      const currentFolderDoc = await Folder.findOne({ _id: currentFolderId, owner: userId });
      if (!currentFolderDoc) break;

      breadcrumbs.push({
        _id: currentFolderDoc._id,
        name: currentFolderDoc.name
      });

      currentFolderId = currentFolderDoc.parentFolder;
    }

    res.json(breadcrumbs.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const softDeleteFolder = async (req, res) => {
  try {
    const folderId = req.params.id;
    const userId = req.user.userId || req.user.id;

    const folder = await Folder.findOne({ _id: folderId, owner: userId });
    if (!folder) return res.status(404).json({ error: "Folder not found." });

    folder.isDeleted = true;
    await folder.save();

    await Folder.updateMany({ owner: userId, path: new RegExp(`^${folder.path}(/|$)`) }, { isDeleted: true });
    await File.updateMany({ owner: userId, folder: folderId }, { isDeleted: true });

    await logActivity(userId, "FOLDER_DELETED", `Deleted folder: ${folder.name}`);

    res.json({ message: "Folder deleted successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};