import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import dns from "node:dns";

// Prefer IPv4 first on Node 17+ to prevent IPv6 DNS timeout with MongoDB Atlas SRV clusters
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder("ipv4first");
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server .env reliably regardless of working directory
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config(); // Fallback to current working directory

import express from "express";
import connectDb, { isDbConnected, getDbState } from "./config/connectDb.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

// Import validation and error handling
import { validateEnv } from "./utils/validateEnv.js";
import { errorMiddleware } from "./utils/errorHandler.js";

// Import routes
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import interviewRouter from "./routes/interview.route.js";
import paymentRouter from "./routes/payment.route.js";

// Validate environment variables
validateEnv();

const app = express();

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        connectSrc: [
          "'self'",
          "https://intellix-ai-aditya.onrender.com",
          "https://intellix-h3la.onrender.com",
          "http://localhost:*",
          "http://127.0.0.1:*",
        ],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
); // Security headers

// CORS origin validation
const configuredFrontendUrls = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

const staticAllowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:5176",
  "http://localhost:3000",
  "https://intellix-ai-aditya.onrender.com",
  "https://intellix-h3la.onrender.com",
  ...configuredFrontendUrls,
];

const isOriginAllowed = (origin) => {
  if (!origin) return true; // Allow requests with no origin (curl, server-to-server, mobile)
  const normalized = origin.replace(/\/$/, "");
  if (staticAllowedOrigins.includes(normalized)) return true;
  // Allow all localhost and 127.0.0.1 origins on any port for local development
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
    return true;
  }
  return false;
};

console.log("🔐 Allowed Static CORS Origins:", staticAllowedOrigins);

app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        console.warn("⚠️ CORS blocked origin:", origin);
        callback(null, false);
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposedHeaders: ["X-Total-Count"],
    maxAge: 86400,
  }),
);

const isDev = process.env.NODE_ENV !== "production";

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // 200 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",
  message: { success: false, message: "Too many requests, please try again later" },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 100 : 25, // Generous in development, reasonable in production
  skipSuccessfulRequests: true,
  skip: (req) => req.method === "OPTIONS",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please wait 15 minutes before trying again.",
  },
});

app.use(limiter); // Apply to all routes
app.use("/api/auth/", authLimiter); // Stricter on auth

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(cookieParser());

// Routes (CORS is already handled above via app.use(cors()))
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/payment", paymentRouter);

// Safe health check handler
const healthCheckHandler = (req, res) => {
  const dbConnected = isDbConnected();
  const dbState = getDbState();
  res.status(200).json({
    status: "OK",
    service: "CandiiQ AI Backend",
    database: {
      connected: dbConnected,
      state: dbState,
    },
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
};

app.get("/health", healthCheckHandler);
app.get("/api/health", healthCheckHandler);

// Test endpoint to verify API connectivity
app.get("/api/test", (req, res) => {
  console.log("🧪 Test endpoint called");
  console.log("Origin:", req.headers.origin);
  console.log("User-Agent:", req.headers["user-agent"]);

  res.json({
    success: true,
    message: "API is working correctly",
    timestamp: new Date(),
    environment: process.env.NODE_ENV,
    corsHeaders: {
      "Access-Control-Allow-Origin": req.headers.origin,
      "Access-Control-Allow-Credentials": "true",
    },
  });
});

// Debug endpoint
app.post("/api/test/auth", (req, res) => {
  console.log("🧪 Test auth endpoint called");
  console.log("Request body:", req.body);
  console.log("Origin:", req.headers.origin);

  res.json({
    success: true,
    message: "Auth endpoint is responding",
    received: req.body,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Error handling middleware (must be last)
app.use(errorMiddleware);

const PORT = process.env.PORT || 8000;
const NODE_ENV = process.env.NODE_ENV || "development";

const startServer = () => {
  const server = app.listen(PORT, "0.0.0.0", () => {
    const baseUrl =
      NODE_ENV === "production"
        ? process.env.BACKEND_URL || "https://intellix-ai-aditya.onrender.com"
        : `http://localhost:${PORT}`;

    console.log(`✅ Server running on port ${PORT}`);
    console.log(`📍 Server URL: ${baseUrl}`);
    console.log(`🌍 Environment: ${NODE_ENV}`);
  });

  // Initiate database connection concurrently on startup
  connectDb().catch((err) => {
    console.warn(`⚠️ Initial MongoDB connection attempt was not completed: ${err.message}`);
    console.warn("   Background reconnection is active and will retry automatically.");
  });

  // Handle server errors
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`❌ Port ${PORT} is already in use (EADDRINUSE).`);
      console.error(`👉 Another instance of the backend or another process is running on port ${PORT}.`);
      console.error(`   To identify the process on Windows: netstat -ano | findstr :${PORT}`);
    } else {
      console.error("❌ Server error:", err);
    }
    process.exit(1);
  });

  // Graceful shutdown
  const handleShutdown = (signal) => {
    console.log(`\n${signal} received, shutting down server gracefully...`);
    server.close(() => {
      console.log("Server closed cleanly.");
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => handleShutdown("SIGTERM"));
  process.on("SIGINT", () => handleShutdown("SIGINT"));
};

startServer();
