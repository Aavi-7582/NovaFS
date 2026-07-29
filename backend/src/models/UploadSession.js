import mongoose from "mongoose";

const uploadSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    filename: { type: String, required: true },
    totalChunks: { type: Number, required: true },
    chunkSize: { type: Number, required: true },
    fileSize: { type: Number, required: true },
    folder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
      default: null,
    },
    // 🔥 Track unique successfully saved chunk indexes
    uploadedChunks: {
      type: [Number],
      default: [], // e.g., [0, 1, 2] [cite: 23, 24]
    },
    status: {
      type: String,
      enum: ["pending", "uploading", "completed"],
      default: "pending",
    },
    // 🔥 Automatic clean up metric tracking for abandoned uploads
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // Enforces a strict 24-hour baseline lifespan [cite: 41]
    }
  },
  { timestamps: true }
);

// High-speed index lookup pass for status query processing optimization
uploadSessionSchema.index({ _id: 1, user: 1 });
// TTL index setup: MongoDB automatically flushes documents matching this time vector
uploadSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const UploadSession = mongoose.model("UploadSession", uploadSessionSchema);
export default UploadSession;