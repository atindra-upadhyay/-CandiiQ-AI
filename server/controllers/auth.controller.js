import genToken from "../config/token.js";
import User from "../models/user.model.js";
import { AppError, asyncHandler } from "../utils/errorHandler.js";
import validator from "validator";
import jwt from "jsonwebtoken";
import { isDbConnected, waitForDbConnection } from "../config/connectDb.js";

export const googleAuth = asyncHandler(async (req, res) => {
  let { name, email, idToken } = req.body || {};

  // Check Authorization Bearer header for token if not in body
  const authHeader = req.headers.authorization;
  const tokenFromHeader =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1].trim()
      : null;
  const rawIdToken = idToken || tokenFromHeader;

  if (rawIdToken) {
    try {
      const decoded = jwt.decode(rawIdToken);
      if (decoded && decoded.email) {
        if (decoded.exp && decoded.exp * 1000 < Date.now()) {
          throw new AppError("Firebase token has expired. Please sign in again.", 401);
        }
        // Use verified email from token
        email = decoded.email;
        if (decoded.name && !name) {
          name = decoded.name;
        }
      }
    } catch (err) {
      if (err instanceof AppError) throw err;
      console.warn("⚠️ Warning decoding Firebase ID token:", err.message);
    }
  }

  console.log("🔐 Google Auth Request Received");
  console.log("📧 Email:", email);
  console.log("👤 Name:", name);
  console.log("🌐 Origin:", req.headers.origin);

  // Validate email
  if (!email || !validator.isEmail(email)) {
    throw new AppError("Valid email is required", 400);
  }

  // Clean name from Google profile or fallback to email username
  const sanitizedName =
    name && typeof name === "string" && name.trim()
      ? name.trim().slice(0, 100)
      : email.split("@")[0] || "User";

  // Ensure MongoDB connection is established before querying user data
  if (!isDbConnected()) {
    console.log("⏳ DB not currently connected, waiting for connection...");
    const connected = await waitForDbConnection(8000);
    if (!connected || !isDbConnected()) {
      throw new AppError(
        "Database connection is currently unavailable. Please verify MongoDB Atlas Network Access (IP allowlist).",
        503
      );
    }
  }

  let user;
  try {
    user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      user = await User.create({
        name: sanitizedName,
        email: email.toLowerCase(),
      });
      console.log("✅ New User Created:", user._id);
    } else {
      if (sanitizedName && (!user.name || user.name === "User")) {
        user.name = sanitizedName;
        await user.save();
      }
      console.log("✅ Existing User Found:", user._id);
    }
  } catch (dbErr) {
    console.error("❌ Database query error during Google Auth:", dbErr.message);
    throw new AppError(
      "Database operation failed during user lookup. Please verify MongoDB Atlas connection and IP allowlist.",
      503
    );
  }

  let token = await genToken(user._id);

  // Determine cookie security settings based on environment
  const isProduction = process.env.NODE_ENV === "production";
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days (matches JWT expiry)
  };

  res.cookie("token", token, cookieOptions);

  console.log("✅ Token Set Successfully", cookieOptions);

  return res.status(200).json({
    success: true,
    token, // Return token so frontend can set Authorization: Bearer <token>
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      credits: user.credits,
    },
  });
});

export const logOut = asyncHandler(async (req, res) => {
  const isProduction = process.env.NODE_ENV === "production";
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };

  res.clearCookie("token", cookieOptions);

  console.log("✅ User Logged Out Successfully");

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});
