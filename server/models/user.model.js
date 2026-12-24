import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      unique: true,
      required: true,
      index: true, // Index for fast queries
      lowercase: true,
    },
    credits: {
      type: Number,
      default: 100,
    },
  },
  { timestamps: true },
);

// Compound index for common queries
userSchema.index({ email: 1, createdAt: -1 });

const User = mongoose.model("User", userSchema);

export default User;
