import ActivityLog from "../models/ActivityLog.js";

export const getLogs = async (req, res) => {
  try {
    let query = {};
    // If not an admin, restrict logs to the requesting user only
    if (req.user.role !== "admin") {
      query.user = req.user.userId;
    }
    
    const logs = await ActivityLog.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("user", "name email");
      
    res.json(logs);
  } catch (error) {
    const logger = (await import('../utils/pinoLogger.js')).default;
    logger.error({ event: 'activitylogs.fetch_error', err: error.message }, 'Error fetching activity logs');
    res.status(500).json({ error: "Failed to fetch activity logs." });
  }
};
