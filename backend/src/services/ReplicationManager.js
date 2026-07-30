import fs from "fs";
import path from "path";
import crypto from "crypto";
import storageConfig from "../config/storageConfig.js";
import NodeStateService from "./NodeStateService.js";

/**
 * ReplicationManager
 * Handles the creation of file replicas across different storage nodes.
 */
class ReplicationManager {
  /**
   * Creates a replica of a file on a different node.
   * @param {string} primaryPath - The physical path of the primary file.
   * @param {string} userId - The user's ID.
   * @param {string} originalFilename - The original name of the file.
   * @returns {string} The physical path of the replica.
   */
  createReplica(primaryPath, userId, originalFilename) {
    if (!fs.existsSync(primaryPath)) {
      throw new Error("Primary file missing, cannot create replica.");
    }

    // Determine the primary node based on the path
    const primaryNode = storageConfig.storageNodes.find(node => primaryPath.startsWith(node.path));
    
    // Find an alternative online node
    const availableNodes = storageConfig.storageNodes.filter(node => 
      node.id !== primaryNode?.id && !NodeStateService.isNodeOffline(node.id)
    );
    
    if (availableNodes.length === 0) {
      throw new Error("No alternative online storage nodes available for replication.");
    }
    
    // Pick the first available alternative node (can be extended to use NodeSelector logic)
    const replicaNode = availableNodes[0];
    
    const userFilesDirectory = path.join(replicaNode.path, userId.toString());
    if (!fs.existsSync(userFilesDirectory)) {
      fs.mkdirSync(userFilesDirectory, { recursive: true });
    }

    const physicalFileUuid = crypto.randomUUID();
    const replicaPath = path.join(userFilesDirectory, `${physicalFileUuid}-${originalFilename}`);

    // Copy file to create replica
    fs.copyFileSync(primaryPath, replicaPath);

    return replicaPath;
  }
}

export default new ReplicationManager();
