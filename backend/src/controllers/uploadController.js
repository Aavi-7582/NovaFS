import StorageManager from "../services/StorageManager.js";
import UploadSession from "../models/UploadSession.js";
import File from "../models/File.js";
import { logActivity } from "../utils/logger.js";



// --- START UPLOAD (Handshake Init Pass) ---
export const startUpload = async (req, res) => {
  try {
    const { filename, fileSize, totalChunks, folder } = req.body;
    const CHUNK_SIZE = 5 * 1024 * 1024; 
    const userId = req.user.userId || req.user.id; 

    const session = await UploadSession.create({
      user: userId,
      filename,
      totalChunks,
      chunkSize: CHUNK_SIZE,
      fileSize,
      folder: folder || null,
      status: "uploading",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // Explicit 24-hour processing shelf-life window [cite: 41]
    });

    StorageManager.createTempSessionDirectory(session._id);


    res.status(201).json({ uploadId: session._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// --- 🔥 CHUNK INGESTION & TRACKER ENGINE ---
export const uploadChunkSlice = async (req, res) => {
  try {
    const { uploadId, chunkIndex } = req.body;
    const parsedChunkIndex = parseInt(chunkIndex, 10);
    const userId = req.user.userId || req.user.id;

    if (!req.file) return res.status(400).json({ error: "Missing file payload fragment stream." });

    // Persist memory buffer chunk straight to target disk sector block via StorageManager
    StorageManager.storeChunk(uploadId, parsedChunkIndex, req.file.buffer);


    // 🔥 Update UploadSession: Record the unique saved chunk index [cite: 24]
    const session = await UploadSession.findOneAndUpdate(
      { _id: uploadId, user: userId },
      { 
        $addToSet: { uploadedChunks: parsedChunkIndex }, // Prevents duplicate array elements [cite: 24, 25]
        $set: { status: "uploading" }
      },
      { new: true }
    );

    if (!session) return res.status(404).json({ error: "No matching active upload session found." });

    res.json({ 
      success: true, 
      uploadedChunks: session.uploadedChunks // Reflects up-to-date chunk status map array to user
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// --- 🔥 GET UPLOAD STATUS (The Heart of Resumability) ---
export const getUploadStatus = async (req, res) => {
  try {
    const { uploadId } = req.params;
    const userId = req.user.userId || req.user.id;

    const session = await UploadSession.findOne({ _id: uploadId, user: userId });
    if (!session) {
      return res.status(404).json({ error: "Active tracking session missing or expired from cluster registers." });
    }

    // Return the precise metadata roadmap to client context [cite: 26]
    res.json({
      uploadId: session._id,
      filename: session.filename,
      uploadedChunks: session.uploadedChunks, // e.g., [0, 1, 2] [cite: 26]
      totalChunks: session.totalChunks,
      fileSize: session.fileSize
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// --- COMPLETE UPLOAD (Merge, Document Commit & Storage Sweep) ---
export const completeUpload = async (req, res) => {
  try {
    const { uploadId } = req.body;
    const userId = req.user.userId || req.user.id;

    const session = await UploadSession.findOne({ _id: uploadId, user: userId });
    if (!session) return res.status(404).json({ error: "Target operational session sequence is missing." });

    // Merge Stream & Storage Sweeping using StorageManager [cite: 16]
    if (session.uploadedChunks.length !== session.totalChunks) {
      return res.status(400).json({ 
        error: `Data Mismatch Error: Map registers indicate missing slices (${session.uploadedChunks.length}/${session.totalChunks}).`
      });
    }

    let finalDestinationFilePath, replicaPath, checksum;
    try {
      const assemblyResult = await StorageManager.assembleFile(
        uploadId, 
        session.totalChunks, 
        userId, 
        session.filename
      );
      finalDestinationFilePath = assemblyResult.primaryPath;
      replicaPath = assemblyResult.replicaPath;
      checksum = assemblyResult.checksum;
    } catch(err) {
       return res.status(400).json({ error: err.message });
    }


    // Map new file to Module 2 storage metadata structure rules
    const committedFileMetadataRecord = await File.create({
      name: session.filename,
      originalName: session.filename,
      size: session.fileSize,
      mimeType: "application/octet-stream",
      owner: userId,
      folder: session.folder,
      storagePath: finalDestinationFilePath,
      replicaPath,
      checksum,
      reliabilityStatus: "healthy",
      uploadStatus: "completed",
    });

    // Update session terminal state mapping records [cite: 40]
    session.status = "completed";
    await session.save();

    // Flush staging memory chunks directory immediately [cite: 20]
    StorageManager.cleanUpTempSession(uploadId);


    res.status(200).json({
      message: "Data fragmentation successfully aggregated and saved.",
      fileMetadata: committedFileMetadataRecord,
    });
    
    // Log Activity
    await logActivity(userId, "FILE_UPLOADED", `Uploaded file: ${session.filename}`);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};