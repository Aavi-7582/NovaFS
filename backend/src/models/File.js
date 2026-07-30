import mongoose from "mongoose";

const fileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    originalName: { type: String, required: true },
    size: { type: Number, required: true },
    mimeType: { type: String, required: true },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    folder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
      default: null,
    },
    storagePath: { type: String, required: true },
    replicaPath: { type: String, default: null },
    checksum: { type: String, default: null },
    reliabilityStatus: {
      type: String,
      enum: ["healthy", "degraded", "corrupted"],
      default: "healthy",
    },
    uploadStatus: {
      type: String,
      enum: ["pending", "uploading", "completed"],
      default: "pending",
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    publicLinkToken: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

fileSchema.index({ owner: 1, folder: 1, isDeleted: 1 });

const File = mongoose.model("File", fileSchema);
export default File;