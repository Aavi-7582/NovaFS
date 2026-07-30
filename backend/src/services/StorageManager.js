import fs from "fs";
import path from "path";
import crypto from "crypto";
import storageConfig from "../config/storageConfig.js";
import nodeSelector from "./NodeSelector.js";
import ChecksumService from "./ChecksumService.js";
import ReplicationManager from "./ReplicationManager.js";
import logger from '../utils/pinoLogger.js';

/**
 * StorageManager Service
 * Abstracts all physical filesystem operations for the distributed storage system.
 */
class StorageManager {
  constructor() {
    this.ensureStorageDirectories();
  }

  /**
   * Ensures that base directories and all node directories exist.
   */
  ensureStorageDirectories() {
    if (!fs.existsSync(storageConfig.TEMP_UPLOADS_DIR)) {
      fs.mkdirSync(storageConfig.TEMP_UPLOADS_DIR, { recursive: true });
    }

    storageConfig.storageNodes.forEach((node) => {
      if (!fs.existsSync(node.path)) {
        fs.mkdirSync(node.path, { recursive: true });
      }
    });
  }

  /**
   * Initializes a temporary session directory for chunk uploads.
   * @param {string} uploadId - The upload session ID.
   */
  createTempSessionDirectory(uploadId) {
    const sessionTempPath = path.join(storageConfig.TEMP_UPLOADS_DIR, uploadId.toString());
    if (!fs.existsSync(sessionTempPath)) {
      fs.mkdirSync(sessionTempPath, { recursive: true });
    }
  }

  /**
   * Stores a file chunk to the temporary staging area.
   * @param {string} uploadId - The upload session ID.
   * @param {number} chunkIndex - The index of the chunk.
   * @param {Buffer} buffer - The raw binary data buffer.
   */
  storeChunk(uploadId, chunkIndex, buffer) {
    const chunkPath = path.join(storageConfig.TEMP_UPLOADS_DIR, uploadId.toString(), `chunk_${chunkIndex}`);
    fs.writeFileSync(chunkPath, buffer);
  }

  /**
   * Assembles all chunks into a final file on a selected storage node.
   * @param {string} uploadId - The upload session ID.
   * @param {number} totalChunks - The expected total number of chunks.
   * @param {string} userId - The ID of the user uploading the file.
   * @param {string} originalFilename - The original name of the file.
   * @returns {Promise<Object>} An object containing primaryPath, replicaPath, and checksum.
   */
  async assembleFile(uploadId, totalChunks, userId, originalFilename) {
    const sessionTempFolder = path.join(storageConfig.TEMP_UPLOADS_DIR, uploadId.toString());
    
    if (!fs.existsSync(sessionTempFolder)) {
      throw new Error("Staging data buffer directories are absent from storage partitions.");
    }

    // Select target storage node via NodeSelector
    const selectedNode = nodeSelector.selectNode();
    
    // Create user-specific directory inside the node
    const userFilesDirectory = path.join(selectedNode.path, userId.toString());
    if (!fs.existsSync(userFilesDirectory)) {
      fs.mkdirSync(userFilesDirectory, { recursive: true });
    }

    const physicalFileUuid = crypto.randomUUID();
    const finalDestinationFilePath = path.join(userFilesDirectory, `${physicalFileUuid}-${originalFilename}`);

    const finalAssetWriteStream = fs.createWriteStream(finalDestinationFilePath);
    
    // Merge chunks
    for (let index = 0; index < totalChunks; index++) {
      const chronologicalChunkAddress = path.join(sessionTempFolder, `chunk_${index}`);
      if (!fs.existsSync(chronologicalChunkAddress)) {
        throw new Error(`Critical Fragment Absence Error: Missing index chunk_${index}`);
      }
      const fileDataBufferSegment = fs.readFileSync(chronologicalChunkAddress);
      finalAssetWriteStream.write(fileDataBufferSegment);
    }
    
    finalAssetWriteStream.end();

    // Wait for the write stream to finish before generating checksum
    await new Promise((resolve, reject) => {
      finalAssetWriteStream.on('finish', resolve);
      finalAssetWriteStream.on('error', reject);
    });

    const checksum = await ChecksumService.generateChecksum(finalDestinationFilePath);
    const replicaPath = ReplicationManager.createReplica(finalDestinationFilePath, userId, originalFilename);

    return {
      primaryPath: finalDestinationFilePath,
      replicaPath,
      checksum,
    };
  }

  /**
   * Cleans up the temporary session directory.
   * @param {string} uploadId - The upload session ID.
   */
  cleanUpTempSession(uploadId) {
    const sessionTempFolder = path.join(storageConfig.TEMP_UPLOADS_DIR, uploadId.toString());
    if (fs.existsSync(sessionTempFolder)) {
      fs.rmSync(sessionTempFolder, { recursive: true, force: true });
    }
  }

  /**
   * Permanently deletes a file and its replica from storage.
   * @param {string} storagePath - The physical path of the primary file to delete.
   * @param {string} replicaPath - The physical path of the replica file to delete.
   */
  deleteFile(storagePath, replicaPath) {
    if (storagePath && fs.existsSync(storagePath)) {
      fs.unlinkSync(storagePath);
    }
    if (replicaPath && fs.existsSync(replicaPath)) {
      fs.unlinkSync(replicaPath);
    }
  }

  /**
   * Checks if a file exists physically on disk.
   * @param {string} storagePath - The physical path to verify.
   * @returns {boolean} True if file exists, false otherwise.
   */
  checkFileExists(storagePath) {
    return fs.existsSync(storagePath);
  }

  /**
   * Creates a read stream for a given file path.
   * @param {string} storagePath - The physical path of the file.
   * @returns {fs.ReadStream} The read stream.
   */
  readFileStream(storagePath) {
    return fs.createReadStream(storagePath);
  }

  /**
   * Retrieves a valid file stream by checking the primary copy, then the replica if necessary.
   * @param {string} primaryPath - Path to the primary file.
   * @param {string} replicaPath - Path to the replica file.
   * @param {string} expectedChecksum - The expected checksum to validate against.
   * @returns {Promise<fs.ReadStream>} A read stream of the valid file.
   */
  async getValidFileStream(primaryPath, replicaPath, expectedChecksum) {
    const isPrimaryValid = await ChecksumService.verifyChecksum(primaryPath, expectedChecksum);
    
    if (isPrimaryValid) {
      return this.readFileStream(primaryPath);
    }

    logger.warn({ event: 'storage.primary_invalid', primaryPath }, `Primary file at ${primaryPath} is invalid or missing. Attempting to use replica.`);

    if (replicaPath) {
      const isReplicaValid = await ChecksumService.verifyChecksum(replicaPath, expectedChecksum);
      if (isReplicaValid) {
        return this.readFileStream(replicaPath);
      }
    }

    throw new Error("Data integrity error: Both primary and replica copies are invalid or missing.");
  }
}

export default new StorageManager();
