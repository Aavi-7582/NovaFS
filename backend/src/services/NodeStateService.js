/**
 * NodeStateService
 * Keeps an in-memory registry of simulated node failures for development/testing.
 */
class NodeStateService {
  constructor() {
    this.failedNodes = new Set();
  }

  /**
   * Marks a node as OFFLINE.
   * @param {string} nodeId - The ID of the node to fail.
   */
  failNode(nodeId) {
    this.failedNodes.add(nodeId);
  }

  /**
   * Marks a node as ONLINE.
   * @param {string} nodeId - The ID of the node to restore.
   */
  restoreNode(nodeId) {
    this.failedNodes.delete(nodeId);
  }

  /**
   * Checks if a node is currently simulated as OFFLINE.
   * @param {string} nodeId - The ID of the node to check.
   * @returns {boolean} True if failed, false otherwise.
   */
  isNodeOffline(nodeId) {
    return this.failedNodes.has(nodeId);
  }
}

export default new NodeStateService();
