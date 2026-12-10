
require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");

const connectDB = require("./config/db");

const {
  initializeSocket,
} = require("./sockets/socket");

const User = require("./models/User");
const Conversation = require("./models/Conversation");
const Message = require("./models/Message");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const conversationRoutes = require(
  "./routes/conversationRoutes"
);

/* ==========================================
   ENVIRONMENT VALIDATION
========================================== */

const requiredEnv = [
  "MONGO_URI",
  "JWT_SECRET",
];

for (const key of requiredEnv) {
  if (!process.env[key]?.trim()) {
    console.error(`Missing environment variable: ${key}`);
    process.exit(1);
  }
}

if (
  process.env.JWT_SECRET.length < 32 ||
  process.env.JWT_SECRET === "REPLACE_WITH_GENERATED_SECRET"
) {
  console.error("Please configure a strong JWT secret");
  process.exit(1);
}

/* ==========================================
   APPLICATION CONFIGURATION
========================================== */

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5001;

const isProduction =
  process.env.NODE_ENV === "production";

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");

if (process.env.TRUST_PROXY === "1") {
  app.set("trust proxy", 1);
}

/* ==========================================
   SECURITY MIDDLEWARE
========================================== */

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const error = new Error("Origin not allowed by CORS");
      error.status = 403;

      return callback(error);
    },

    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

/* ==========================================
   RATE LIMITING
========================================== */

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

/* ==========================================
   REQUEST PARSERS
========================================== */

app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
    parameterLimit: 1000,
  })
);

app.use(cookieParser());

app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

/* ==========================================
   ROOT ROUTE
========================================== */

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ConnectHub Pro API is running",
    version: "1.0.0",
  });
});

/* ==========================================
   HEALTH CHECK
========================================== */

app.get("/api/health", (req, res) => {
  const connected =
    mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    success: connected,

    status: connected
      ? "healthy"
      : "unhealthy",

    database: connected
      ? "connected"
      : "disconnected",

    uptime: Math.floor(process.uptime()),

    timestamp: new Date().toISOString(),
  });
});

/* ==========================================
   API ROUTES
========================================== */

app.use("/api/auth", authRoutes);

app.use("/api/users", userRoutes);

app.use(
  "/api/conversations",
  conversationRoutes
);

/* ==========================================
   NOT FOUND HANDLER
========================================== */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

/* ==========================================
   GLOBAL ERROR HANDLER
========================================== */

app.use((error, req, res, next) => {
  console.error("Server Error:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  const statusCode =
    error.statusCode || error.status || 500;

  res.status(statusCode).json({
    success: false,

    message:
      isProduction && statusCode >= 500
        ? "Internal server error"
        : error.message || "Internal server error",
  });
});

/* ==========================================
   START SERVER
========================================== */

const startServer = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.init(),
      Conversation.init(),
      Message.init(),
    ]);

    initializeSocket(server, allowedOrigins);

    server.listen(PORT, () => {
      console.log("======================================");
      console.log("ConnectHub Pro Backend Started");
      console.log(`Port: ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
      console.log(`API: http://localhost:${PORT}`);
      console.log("Authentication System Enabled");
      console.log("Socket Authentication Enabled");
      console.log("User Search Enabled");
      console.log("Conversation System Enabled");
      console.log("Security Middleware Enabled");
      console.log("======================================");
    });

  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);
  }
};

server.on("error", (error) => {
  console.error("HTTP Server Error:", error.message);
  process.exit(1);
});

startServer();
