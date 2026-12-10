
const User = require("../models/User");

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ==========================================
   SEARCH USERS
========================================== */

exports.searchUsers = async (req, res) => {
  try {
    const search = req.query.search;

    if (
      typeof search !== "string" ||
      search.trim().length < 2 ||
      search.trim().length > 60
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter 2-60 characters to search users",
      });
    }

    const pattern = new RegExp(
      escapeRegex(search.trim()),
      "i"
    );

    const users = await User.find({
      _id: { $ne: req.user._id },
      isActive: true,
      $or: [
        { name: pattern },
        { username: pattern },
      ],
    })
      .select("name username avatar bio status lastSeen")
      .sort({ name: 1, _id: 1 })
      .limit(30)
      .lean();

    return res.status(200).json({
      success: true,
      users,
    });

  } catch (error) {
    console.error("User search error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to search users",
    });
  }
};
