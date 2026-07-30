import fs from "fs";
import storageConfig from "../config/storageConfig.js";
import NodeStateService from "./NodeStateService.js";

/**
 * HealthService
 * Responsible for checking and returning the health status of storage nodes.
 */
class HealthService {
  /**
   * Retrieves the health status for all configured storage nodes.
   * @returns {Array<Object>} List of node statuses.
   */
  getOverallHealth() {
    return storageConfig.storageNodes.map(node => {
      let isOnline = true;
      let reason = null;

      // 1. Check if node is simulated as offline
      if (NodeStateService.isNodeOffline(node.id)) {
        isOnline = false;
        reason = "Simulated Failure";
      } 
      // 2. Check if physical directory exists
      else if (!fs.existsSync(node.path)) {
        isOnline = false;
        reason = "Directory not found";
      }
      // 3. (Optional) Could check if writable, but checking existence is enough for now

      return {
        nodeId: node.id,
        path: node.path,
        status: isOnline ? "ONLINE" : "OFFLINE",
        reason: reason
      };
    });
  }
}

export default new HealthService();
