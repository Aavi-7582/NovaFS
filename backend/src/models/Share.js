import mongoose from "mongoose";

const shareSchema = new mongoose.Schema({
  itemType: { type: String, enum: ["File", "Folder"], required: true },
  item: { type: mongoose.Schema.Types.ObjectId, refPath: "itemType", required: true },
  sharedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  sharedWith: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, 
  permission: { type: String, enum: ["view", "edit"], default: "view" },
  accessKey: { type: String, unique: true }, 
  expiresAt: { type: Date, default: null } 
}, { timestamps: true });

shareSchema.index({ item: 1, sharedWith: 1 });
shareSchema.index({ accessKey: 1 });

const Share = mongoose.model("Share", shareSchema);
export default Share;