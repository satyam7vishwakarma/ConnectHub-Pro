
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  register,
  login,
  getMe,
  updateProfile,
} = require("../controllers/authController");

const {
  uploadProfileAvatar,
  deleteProfileAvatar,
  changePassword,
} = require("../controllers/profileController");

const {
  uploadAvatar,
} = require("../middleware/avatarMiddleware");

const {
  protect,
} = require("../middleware/authMiddleware");

const router = express.Router();

/* =========================================
   RATE LIMITERS
========================================= */

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts",
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts",
  },
});

const profileLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => req.user._id.toString(),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many profile updates",
  },
});

const avatarLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user._id.toString(),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many profile photo updates",
  },
});

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user._id.toString(),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password change attempts",
  },
});

/* =========================================
   PUBLIC ROUTES
========================================= */

router.post(
  "/register",
  registerLimiter,
  register
);

router.post(
  "/login",
  loginLimiter,
  login
);

/* =========================================
   PROTECTED ROUTES
========================================= */

router.get(
  "/me",
  protect,
  getMe
);

router.patch(
  "/profile",
  protect,
  profileLimiter,
  updateProfile
);

router.post(
  "/avatar",
  protect,
  avatarLimiter,
  uploadAvatar,
  uploadProfileAvatar
);

router.delete(
  "/avatar",
  protect,
  avatarLimiter,
  deleteProfileAvatar
);

router.patch(
  "/change-password",
  protect,
  passwordLimiter,
  changePassword
);

module.exports = router;
