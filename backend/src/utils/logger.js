import ActivityLog from "../models/ActivityLog.js";

export const logActivity = async (userId, action, details = "") => {
  try {
    if (!userId) return;
    await ActivityLog.create({
      user: userId,
      action,
      details,
    });
  } catch (error) {
    const pino = (await import('./pinoLogger.js')).default;
    pino.error({ event: 'activitylog.create_failed', err: error.message }, 'Failed to log activity');
  }
};
