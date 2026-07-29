// src/models/FileShare.js
import mongoose from "mongoose";

const fileShareSchema = new mongoose.Schema(
  {
    file: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "File",
      required: true,
    },
    sharedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sharedWith: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    permission: {
      type: String,
      enum: ["view", "edit"], // Strictly matches Access Matrix constraints
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true, // Enables soft revocation tracking loops
    },
    expiresAt: {
      type: Date,
      default: null, // Ready for future 7-day flushes without migrations
    }
  },
  { timestamps: true }
);

// High-speed compounds indexing optimization layer
fileShareSchema.index({ file: 1, sharedWith: 1, isActive: 1 });

const FileShare = mongoose.model("FileShare", fileShareSchema);
export default FileShare;