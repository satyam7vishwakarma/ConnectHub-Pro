const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const verifyToken = async (token) => {
  if (
    typeof token !== "string" ||
    !token ||
    token.length > 4096
  ) {
    throw new Error("Invalid token");
  }

  const decoded = jwt.verify(
    token,
    process.env.JWT_SECRET,
    {
      algorithms: ["HS256"],
      issuer: "connecthub-pro",
      audience: "connecthub-client",
    }
  );

  if (
    !decoded ||
    typeof decoded !== "object" ||
    typeof decoded.id !== "string" ||
    !mongoose.isValidObjectId(decoded.id) ||
    !Number.isSafeInteger(decoded.ver) ||
    decoded.ver < 0 ||
    !Number.isSafeInteger(decoded.exp)
  ) {
    throw new Error("Invalid token");
  }

  const user = await User.findById(decoded.id)
    .select("-password");

  if (!user || !user.isActive) {
    throw new Error("Account unavailable");
  }

  if ((user.tokenVersion ?? 0) !== decoded.ver) {
    throw new Error("Session revoked");
  }

  return {
    user,
    expiresAt: decoded.exp * 1000,
  };
};

const protect = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (
      typeof authorization !== "string" ||
      !authorization.startsWith("Bearer ")
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authorization.slice(7).trim();

    const { user } = await verifyToken(token);

    req.user = user;

    return next();

  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid, expired or revoked session",
    });
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  return next();
};

module.exports = {
  protect,
  isAdmin,
  verifyToken,
};
