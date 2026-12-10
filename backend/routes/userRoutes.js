
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  protect,
} = require("../middleware/authMiddleware");

const {
  searchUsers,
} = require("../controllers/userController");

const router = express.Router();

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many searches. Please try again later.",
  },
});

router.use(protect);

router.get(
  "/search",
  searchLimiter,
  searchUsers
);

module.exports = router;
