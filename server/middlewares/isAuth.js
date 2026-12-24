import jwt from "jsonwebtoken";
import { AppError, asyncHandler } from "../utils/errorHandler.js";
import User from "../models/user.model.js";
import { isDbConnected, waitForDbConnection } from "../config/connectDb.js";

const isAuth = asyncHandler(async (req, res, next) => {
  try {
    let token = null;

    // 1. Check Authorization: Bearer <token> header first
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1].trim();
    } else if (req.cookies && req.cookies.token) {
      // 2. Fall back to cookie
      token = req.cookies.token;
    }

    if (!token) {
      throw new AppError("No authentication token provided", 401);
    }

    // Try verifying as CandiiQ application JWT
    try {
      const verifyToken = jwt.verify(token, process.env.JWT_SECRET);
      if (verifyToken && verifyToken.userId) {
        req.userId = verifyToken.userId;
        return next();
      }
    } catch (jwtErr) {
      // If verification with JWT_SECRET failed, check if it is a valid Firebase ID token
      const decodedFb = jwt.decode(token);
      if (
        decodedFb &&
        decodedFb.email &&
        (decodedFb.aud === "intellix-daf8c" ||
          decodedFb.iss?.includes("securetoken.google.com"))
      ) {
        if (decodedFb.exp && decodedFb.exp * 1000 < Date.now()) {
          throw new AppError("Token has expired", 401);
        }

        if (!isDbConnected()) {
          const connected = await waitForDbConnection(3000);
          if (!connected || !isDbConnected()) {
            throw new AppError("Database connection is currently unavailable", 503);
          }
        }

        const user = await User.findOne({ email: decodedFb.email.toLowerCase() });
        if (user) {
          req.userId = user._id;
          return next();
        }
      }

      if (jwtErr.name === "TokenExpiredError") {
        throw new AppError("Token has expired", 401);
      }
      if (jwtErr.name === "JsonWebTokenError") {
        throw new AppError("Invalid token format", 401);
      }
      throw jwtErr;
    }

    throw new AppError("Invalid token", 401);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(error.message || "Authentication failed", 401);
  }
});

export default isAuth;
