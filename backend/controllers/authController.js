
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernameRegex = /^[a-z0-9_]{3,30}$/;

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  avatar: user.avatar,
  bio: user.bio,
  status: user.status,
  lastSeen: user.lastSeen,
  role: user.role,
  createdAt: user.createdAt,
});

/* ==========================================
   REGISTER USER
========================================== */

exports.register = async (req, res) => {
  try {
    const {
      name,
      username,
      email,
      password,
    } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const cleanName = name.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 60) {
      return res.status(400).json({
        success: false,
        message: "Name must contain 2-60 characters",
      });
    }

    if (!usernameRegex.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message:
          "Username must contain 3-30 letters, numbers or underscores",
      });
    }

    if (
      cleanEmail.length > 254 ||
      !emailRegex.test(cleanEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address",
      });
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain at least 8 characters and at most 72 bytes",
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: cleanEmail },
        { username: cleanUsername },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email or username already registered",
      });
    }

    const user = await User.create({
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      password,
      role: "user",
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      token: generateToken(user),
      user: formatUser(user),
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email or username already registered",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid registration details",
      });
    }

    console.error("Registration error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
};

/* ==========================================
   LOGIN USER
========================================== */

exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body || {};

    if (
      typeof identifier !== "string" ||
      typeof password !== "string" ||
      !identifier.trim() ||
      identifier.length > 254 ||
      !password ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Email or username and password required",
      });
    }

    const cleanIdentifier =
      identifier.trim().toLowerCase();

    const user = await User.findOne({
      $or: [
        { email: cleanIdentifier },
        { username: cleanIdentifier },
      ],
    }).select("+password");

    if (
      !user ||
      !(await user.comparePassword(password))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid login credentials",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is disabled",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: generateToken(user),
      user: formatUser(user),
    });

  } catch (error) {
    console.error("Login error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
};

/* ==========================================
   GET CURRENT USER
========================================== */

exports.getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUser(req.user),
  });
};

/* ==========================================
   UPDATE PROFILE
========================================== */

exports.updateProfile = async (req, res) => {
  try {
    const { name, bio } = req.body || {};

    const updates = {};

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 60
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid name",
        });
      }

      updates.name = name.trim();
    }

    if (bio !== undefined) {
      if (
        typeof bio !== "string" ||
        bio.trim().length > 250
      ) {
        return res.status(400).json({
          success: false,
          message: "Bio cannot exceed 250 characters",
        });
      }

      updates.bio = bio.trim();
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "No valid profile fields provided",
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.user._id,
        isActive: true,
      },
      {
        $set: updates,
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: formatUser(user),
    });

  } catch (error) {
    console.error("Profile update error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Profile update failed",
    });
  }
};

