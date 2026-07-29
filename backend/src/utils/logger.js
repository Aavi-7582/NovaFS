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
    console.error("Failed to log activity:", error);
  }
};
