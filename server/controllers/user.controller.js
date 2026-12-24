import User from "../models/user.model.js";
import { asyncHandler } from "../utils/errorHandler.js";
import jwt from "jsonwebtoken";
import { isDbConnected, waitForDbConnection } from "../config/connectDb.js";

export const getCurrentUser = asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;
  const token = bearerToken || req.cookies?.token;

  if (!token) {
    return res.status(200).json({
      success: true,
      authenticated: false,
      data: null,
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(200).json({
      success: true,
      authenticated: false,
      data: null,
    });
  }

  if (!isDbConnected()) {
    const connected = await waitForDbConnection(6000);
    if (!connected || !isDbConnected()) {
      return res.status(200).json({
        success: true,
        authenticated: false,
        data: null,
        message: "Database currently unavailable",
      });
    }
  }

  try {
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(200).json({
        success: true,
        authenticated: false,
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      authenticated: true,
      data: user,
    });
  } catch (err) {
    console.warn("⚠️ Error fetching current user:", err.message);
    res.status(200).json({
      success: true,
      authenticated: false,
      data: null,
    });
  }
});
