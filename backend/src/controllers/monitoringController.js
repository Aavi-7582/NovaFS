import HealthService from "../services/HealthService.js";
import MetricsService from "../services/MetricsService.js";
import NodeStateService from "../services/NodeStateService.js";
import mongoose from 'mongoose';
import appConfig from '../config/appConfig.js';
import logger from '../utils/pinoLogger.js';

export const getHealth = (req, res) => {
  try {
    const nodes = HealthService.getOverallHealth();
    const onlineNodes = nodes.filter(n => n.status === 'ONLINE').length;
    const totalNodes = nodes.length;

    const dbState = (() => {
      const state = mongoose.connection.readyState; // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
      if (state === 1) return 'connected';
      if (state === 2) return 'connecting';
      return 'disconnected';
    })();

    const status = (dbState === 'connected' && onlineNodes === totalNodes) ? 'healthy' : (dbState === 'connected' ? 'degraded' : 'unhealthy');

    const payload = {
      status,
      database: dbState,
      storageNodes: { configured: totalNodes, online: onlineNodes },
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      version: appConfig.NODE_ENV || 'development'
    };

    logger.info({ event: 'health.query', payload: { status, dbState, totalNodes, onlineNodes } }, 'Health check');
    res.json(payload);
  } catch (err) {
    logger.error({ event: 'health.error', err: err.message }, 'Failed to compute health');
    res.status(500).json({ error: err.message });
  }
};

export const getMetrics = async (req, res) => {
  try {
    const metrics = await MetricsService.getSystemMetrics();
    res.json(metrics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const simulateNodeFailure = (req, res) => {
  try {
    const { nodeId } = req.params;
    NodeStateService.failNode(nodeId);
    res.json({ message: `Node ${nodeId} is now simulated as OFFLINE.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const simulateNodeRestore = (req, res) => {
  try {
    const { nodeId } = req.params;
    NodeStateService.restoreNode(nodeId);
    res.json({ message: `Node ${nodeId} is now simulated as ONLINE.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
