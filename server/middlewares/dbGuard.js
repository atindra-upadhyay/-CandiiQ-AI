import { isDbConnected, waitForDbConnection, getDbState } from "../config/connectDb.js";

/**
 * Middleware that ensures MongoDB is connected before handling database-dependent routes.
 * Waits for active connection or reconnection up to 8 seconds before returning 503.
 */
export const requireDbConnection = async (req, res, next) => {
  if (isDbConnected()) {
    return next();
  }

  // If DB is currently connecting, disconnected, or reconnecting, wait up to 8 seconds
  const connected = await waitForDbConnection(8000);

  if (connected && isDbConnected()) {
    return next();
  }

  const currentState = getDbState();
  console.warn(`⚠️ Request to ${req.originalUrl} blocked: Database state is '${currentState}'.`);

  return res.status(503).json({
    success: false,
    statusCode: 503,
    message:
      "Database connection is currently unavailable. Please verify MongoDB Atlas IP allowlist or network settings.",
    code: "DB_UNAVAILABLE",
    state: currentState,
  });
};

export default requireDbConnection;
