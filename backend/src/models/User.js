import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      index: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    refreshToken: String,

    // --- Added for Module 2: Storage Quota Management ---
    storageQuota: { 
      type: Number, 
      default: 5 * 1024 * 1024 * 1024 // 5GB baseline default in bytes
    },
    
    storageUsed: { 
      type: Number, 
      default: 0 // Track user's total active storage weight in bytes
    }
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;