import fs from "fs";
import storageConfig from "../config/storageConfig.js";
import File from "../models/File.js";

/**
 * MetricsService
 * Aggregates storage usage and system-level metrics.
 */
class MetricsService {
  /**
   * Computes the total byte size of a given directory recursively.
   * @param {string} dirPath - Path to calculate size for.
   * @returns {number} Size in bytes.
   */
  getDirectorySize(dirPath) {
    let totalSize = 0;
    if (!fs.existsSync(dirPath)) return 0;

    const files = fs.readdirSync(dirPath, { withFileTypes: true });
    
    for (const file of files) {
      const fullPath = `${dirPath}/${file.name}`;
      if (file.isDirectory()) {
        totalSize += this.getDirectorySize(fullPath);
      } else {
        totalSize += fs.statSync(fullPath).size;
      }
    }
    
    return totalSize;
  }

  /**
   * Retrieves all system and node metrics.
   * @returns {Promise<Object>} The aggregated metrics object.
   */
  async getSystemMetrics() {
    // 1. Collect Node-Level Metrics
    const nodeMetrics = storageConfig.storageNodes.map(node => {
      const usedSpaceBytes = this.getDirectorySize(node.path);
      return {
        nodeId: node.id,
        usedSpaceBytes,
        usedSpaceMB: (usedSpaceBytes / (1024 * 1024)).toFixed(2)
      };
    });

    const totalStorageConsumed = nodeMetrics.reduce((acc, curr) => acc + curr.usedSpaceBytes, 0);

    // 2. Collect System-Level DB Metrics
    const allFiles = await File.find({ isDeleted: false });
    
    let healthyCount = 0;
    let degradedCount = 0;
    let corruptedCount = 0;
    let replicaCount = 0;

    allFiles.forEach(f => {
      if (f.reliabilityStatus === "healthy") healthyCount++;
      else if (f.reliabilityStatus === "degraded") degradedCount++;
      else if (f.reliabilityStatus === "corrupted") corruptedCount++;

      if (f.replicaPath) replicaCount++;
    });

    return {
      nodes: nodeMetrics,
      system: {
        totalFiles: allFiles.length,
        healthyFiles: healthyCount,
        degradedFiles: degradedCount,
        corruptedFiles: corruptedCount,
        totalReplicas: replicaCount,
        totalStorageConsumedBytes: totalStorageConsumed,
        totalStorageConsumedMB: (totalStorageConsumed / (1024 * 1024)).toFixed(2)
      }
    };
  }
}

export default new MetricsService();
