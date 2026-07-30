import storageConfig from "../config/storageConfig.js";
import NodeStateService from "./NodeStateService.js";

/**
 * NodeSelector Service
 * Responsible for selecting the appropriate storage node for a new file.
 */
class NodeSelector {
  constructor() {
    this.nodes = storageConfig.storageNodes;
    this.currentIndex = 0;
  }

  /**
   * Selects a node using Round Robin placement.
   * @returns {Object} The selected node configuration { id, path }.
   */
  selectNode() {
    // Filter out simulated offline nodes
    const onlineNodes = this.nodes.filter(node => !NodeStateService.isNodeOffline(node.id));

    if (onlineNodes.length === 0) {
      throw new Error("No online storage nodes available.");
    }
    
    // Round robin selection among online nodes
    const node = onlineNodes[this.currentIndex % onlineNodes.length];
    this.currentIndex = (this.currentIndex + 1) % onlineNodes.length;
    
    return node;
  }
}

export default new NodeSelector();
