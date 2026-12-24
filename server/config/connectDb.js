import mongoose from "mongoose";
import dns from "node:dns";

// Prefer IPv4 over IPv6 on Node 17+ to prevent Windows DNS resolution hangs on MongoDB Atlas SRV records
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder("ipv4first");
}

/**
 * Safely masks database credentials from connection strings for logging.
 */
export const sanitizeMongoUri = (uri) => {
  if (!uri || typeof uri !== "string") return "[empty uri]";
  try {
    return uri.replace(/\/\/([^:]+):([^@]+)@/, "//$1:******@");
  } catch {
    return "[hidden uri]";
  }
};

/**
 * Check if MongoDB is currently in connected state.
 * 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
 */
export const isDbConnected = () => {
  return mongoose.connection.readyState === 1;
};

/**
 * Get human-readable connection status.
 */
export const getDbState = () => {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
};

let isConnecting = false;
let reconnectTimer = null;
let listenersInitialized = false;

/**
 * Wait for database connection to be established within a given timeout.
 * If currently disconnected, actively initiates a connection attempt.
 */
export const waitForDbConnection = async (timeoutMs = 8000) => {
  if (isDbConnected()) {
    return true;
  }

  // If not currently connecting and not connected, initiate connection
  if (!isConnecting && mongoose.connection.readyState === 0) {
    connectDb().catch(() => {});
  }

  return new Promise((resolve) => {
    let settled = false;

    const timeout = setTimeout(() => {
      cleanup();
      if (!settled) {
        settled = true;
        resolve(isDbConnected());
      }
    }, timeoutMs);

    const onConnected = () => {
      cleanup();
      if (!settled) {
        settled = true;
        resolve(true);
      }
    };

    const cleanup = () => {
      clearTimeout(timeout);
      mongoose.connection.removeListener("connected", onConnected);
      mongoose.connection.removeListener("open", onConnected);
    };

    mongoose.connection.once("connected", onConnected);
    mongoose.connection.once("open", onConnected);
  });
};

const setupConnectionListeners = () => {
  if (listenersInitialized) return;
  listenersInitialized = true;

  mongoose.connection.on("connected", () => {
    console.log("✅ MongoDB Atlas connected successfully");
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("⚠️ MongoDB Atlas disconnected.");
    scheduleReconnect();
  });

  mongoose.connection.on("reconnected", () => {
    console.log("🔄 MongoDB Atlas reconnected successfully");
  });

  mongoose.connection.on("error", (err) => {
    console.error(`❌ MongoDB connection error: ${err.message}`);
  });
};

const scheduleReconnect = (delayMs = 5000) => {
  if (reconnectTimer || isConnecting || isDbConnected()) return;
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    try {
      await connectDb();
    } catch {
      // Handled inside connectDb
    }
  }, delayMs);
};

export const connectDb = async () => {
  if (isDbConnected()) {
    return true;
  }

  if (isConnecting) {
    return waitForDbConnection(8000);
  }

  isConnecting = true;
  setupConnectionListeners();

  try {
    const mongoUri = process.env.MONGODB_URL;
    if (!mongoUri) {
      throw new Error("MONGODB_URL environment variable is not defined");
    }

    console.log("🔄 Attempting to connect to MongoDB Atlas...");
    console.log(`📡 Cluster URI: ${sanitizeMongoUri(mongoUri)}`);

    await mongoose.connect(mongoUri, {
      dbName: process.env.DB_NAME || "candiiq",
      retryWrites: true,
      w: "majority",
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      minPoolSize: 1,
      family: 4, // Force IPv4 to prevent IPv6 SRV lookup timeouts on Windows
    });

    console.log("✅ MongoDB Atlas connection established");
    isConnecting = false;
    return true;
  } catch (error) {
    isConnecting = false;
    console.error(`❌ DataBase Connection Error: ${error.message}`);

    const isTlsAlert80 =
      error.message?.includes("SSL alert number 80") ||
      error.message?.includes("tlsv1 alert internal error") ||
      error.cause?.code === "ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR";

    const isServerSelectionError =
      error.name === "MongoServerSelectionError" ||
      error.name === "MongooseServerSelectionError";

    if (isTlsAlert80 || isServerSelectionError) {
      console.error("\n==================================================================");
      console.error("⚠️  MONGODB ATLAS NETWORK ACCESS / IP ALLOWLIST REQUIREMENT");
      console.error("==================================================================");
      console.error("MongoDB Atlas actively rejected the TLS handshake (SSL alert 80 / Server Selection).");
      console.error("This occurs because your cluster only accepts connections from allowlisted IPv4 addresses.");
      console.error("\n👉 HOW TO FIX IN MONGODB ATLAS:");
      console.error(" 1. Log in to your MongoDB Atlas dashboard (https://cloud.mongodb.com)");
      console.error(" 2. In the left navigation, go to 'Security' -> 'Network Access'");
      console.error(" 3. Click '+ Add IP Address'");
      console.error(" 4. Enter '0.0.0.0/0' (Recommended: allows access anywhere, prevents dynamic IP disconnects)");
      console.error("    OR enter your current public IPv4 address: '106.221.225.98/32'");
      console.error("    NOTE: If your browser auto-added an IPv6 address (2401:4900:...), the cluster communicates via IPv4, so IPv4 106.221.225.98/32 or 0.0.0.0/0 must be present!");
      console.error(" 5. Click 'Confirm' and wait ~15-30 seconds for Atlas to apply changes.");
      console.error("==================================================================\n");
    } else if (error.code === 8000 || error.message?.includes("bad auth")) {
      console.error("\n==================================================================");
      console.error("⚠️  MONGODB ATLAS AUTHENTICATION ERROR");
      console.error("==================================================================");
      console.error("Invalid database username or password in MONGODB_URL.");
      console.error("Please verify Database Access credentials in MongoDB Atlas console.");
      console.error("==================================================================\n");
    }

    // Schedule background retry
    scheduleReconnect(6000);
    throw error;
  }
};

export default connectDb;
