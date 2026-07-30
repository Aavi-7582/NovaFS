import File from "../models/File.js";
import ChecksumService from "./ChecksumService.js";
import ReplicationManager from "./ReplicationManager.js";
import fs from "fs";
import logger from '../utils/pinoLogger.js';

/**
 * RecoveryService
 * Responsible for detecting missing replicas and recovering them.
 */
class RecoveryService {
  /**
   * Scans all files and recovers missing or corrupted replicas.
   * Updates the file's reliabilityStatus.
   * @returns {Promise<Object>} Statistics on the recovery process.
   */
  async runRecovery() {
    logger.info({ event: 'recovery.scan.start' }, 'Starting manual recovery scan...');
    const stats = {
      scanned: 0,
      recovered: 0,
      failed: 0,
    };

    const files = await File.find({ isDeleted: false });

    for (const file of files) {
      stats.scanned++;
      let needsUpdate = false;
      
      const primaryExists = fs.existsSync(file.storagePath);
      const primaryValid = primaryExists && await ChecksumService.verifyChecksum(file.storagePath, file.checksum);

      const replicaExists = file.replicaPath ? fs.existsSync(file.replicaPath) : false;
      const replicaValid = replicaExists && await ChecksumService.verifyChecksum(file.replicaPath, file.checksum);

      if (primaryValid && replicaValid) {
        if (file.reliabilityStatus !== "healthy") {
          file.reliabilityStatus = "healthy";
          needsUpdate = true;
        }
      } else if (!primaryValid && !replicaValid) {
        file.reliabilityStatus = "corrupted";
        needsUpdate = true;
        stats.failed++;
        logger.error({ event: 'recovery.file_corrupted', fileId: file._id }, `File ${file._id} is completely corrupted or missing both copies.`);
      } else {
        // One copy is valid, one is not
        try {
          if (primaryValid && !replicaValid) {
            // Recreate replica from primary
            if (file.replicaPath && fs.existsSync(file.replicaPath)) {
              fs.unlinkSync(file.replicaPath); // Remove corrupted replica
            }
            file.replicaPath = ReplicationManager.createReplica(file.storagePath, file.owner, file.originalName);
          } else if (!primaryValid && replicaValid) {
            // Recreate primary from replica (copy back)
            if (fs.existsSync(file.storagePath)) {
              fs.unlinkSync(file.storagePath); // Remove corrupted primary
            }
            fs.copyFileSync(file.replicaPath, file.storagePath);
          }
          
          file.reliabilityStatus = "healthy";
          needsUpdate = true;
          stats.recovered++;
          logger.info({ event: 'recovery.file_recovered', fileId: file._id }, `Recovered file ${file._id} successfully.`);
        } catch (err) {
          logger.error({ event: 'recovery.file_recovery_failed', fileId: file._id, err: err.message }, `Failed to recover file ${file._id}`);
          file.reliabilityStatus = "degraded";
          needsUpdate = true;
          stats.failed++;
        }
      }

      if (needsUpdate) {
        await file.save();
      }
    }

    logger.info({ event: 'recovery.scan.complete', stats }, 'Recovery scan completed.');
    return stats;
  }
}

export default new RecoveryService();
