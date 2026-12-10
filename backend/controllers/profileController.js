
const bcrypt = require("bcryptjs");
const { randomUUID } = require("crypto");

const User = require("../models/User");
const { supabase } = require("../config/supabase");

const AVATAR_BUCKET = "avatars";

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

/* =========================================
   IMAGE VALIDATION
========================================= */

const validateImage = (file) => {
  const buffer = file.buffer;

  if (file.mimetype === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (file.mimetype === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([
          137, 80, 78, 71, 13, 10, 26, 10,
        ])
      )
    );
  }

  if (file.mimetype === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  return false;
};

/* =========================================
   REMOVE OLD AVATAR
========================================= */

const removeOldAvatar = async (url, userId) => {
  if (!url) return;

  try {
    const parsed = new URL(url);

    const storageOrigin = new URL(
      process.env.SUPABASE_URL
    ).origin;

    if (parsed.origin !== storageOrigin) return;

    const prefix =
      `/storage/v1/object/public/${AVATAR_BUCKET}/`;

    if (!parsed.pathname.startsWith(prefix)) return;

    const path = decodeURIComponent(
      parsed.pathname.slice(prefix.length)
    );

    const expectedPrefix = `users/${userId}/`;

    if (!path.startsWith(expectedPrefix)) return;

    const filename = path.slice(expectedPrefix.length);

    if (
      !/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(filename)
    ) return;

    const { error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .remove([path]);

    if (error) {
      console.error(
        "Avatar cleanup failed:",
        error.message
      );
    }
  } catch (error) {
    console.error(
      "Avatar cleanup failed:",
      error.message
    );
  }
};

/* =========================================
   UPLOAD PROFILE PHOTO
========================================= */

exports.uploadProfileAvatar = async (req, res) => {
  let uploadedPath = null;
  let saved = false;

  try {
    const file = req.file;

    if (!file || !validateImage(file)) {
      return res.status(400).json({
        success: false,
        message: "Invalid image file",
      });
    }

    const user = await User.findOne({
      _id: req.user._id,
      isActive: true,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const extensions = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    const extension = extensions[file.mimetype];

    const path =
      `users/${user._id}/${randomUUID()}.${extension}`;

    const { error: uploadError } =
      await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, file.buffer, {
          contentType: file.mimetype,
          cacheControl: "3600",
          upsert: false,
        });

    if (uploadError) {
      throw uploadError;
    }

    uploadedPath = path;

    const { data } = supabase.storage
      .from(AVATAR_BUCKET)
      .getPublicUrl(path);

    const oldAvatar = user.avatar || "";

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        isActive: true,
        avatar: oldAvatar,
      },
      {
        $set: {
          avatar: data.publicUrl,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedUser) {
      await supabase.storage
        .from(AVATAR_BUCKET)
        .remove([uploadedPath]);

      uploadedPath = null;

      return res.status(409).json({
        success: false,
        message: "Profile changed. Please try again.",
      });
    }

    saved = true;

    await removeOldAvatar(oldAvatar, user._id);

    return res.status(200).json({
      success: true,
      message: "Profile photo updated successfully",
      user: formatUser(updatedUser),
    });

  } catch (error) {
    if (uploadedPath && !saved) {
      try {
        const existing = await User.findById(
          req.user._id
        ).select("avatar");

        const { data } = supabase.storage
          .from(AVATAR_BUCKET)
          .getPublicUrl(uploadedPath);

        if (existing?.avatar !== data.publicUrl) {
          await supabase.storage
            .from(AVATAR_BUCKET)
            .remove([uploadedPath]);
        }
      } catch (cleanupError) {
        console.error(
          "Upload cleanup failed:",
          cleanupError.message
        );
      }
    }

    console.error("Avatar upload:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to upload profile photo",
    });
  }
};

/* =========================================
   DELETE PROFILE PHOTO
========================================= */

exports.deleteProfileAvatar = async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.user._id,
      isActive: true,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const oldAvatar = user.avatar || "";

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        isActive: true,
        avatar: oldAvatar,
      },
      {
        $set: {
          avatar: "",
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedUser) {
      return res.status(409).json({
        success: false,
        message: "Profile changed. Please try again.",
      });
    }

    await removeOldAvatar(oldAvatar, user._id);

    return res.json({
      success: true,
      message: "Profile photo removed successfully",
      user: formatUser(updatedUser),
    });

  } catch (error) {
    console.error("Avatar delete:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to remove profile photo",
    });
  }
};

/* =========================================
   CHANGE PASSWORD
========================================= */

exports.changePassword = async (req, res) => {
  try {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body || {};

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "All password fields are required",
      });
    }

    if (
      !currentPassword ||
      Buffer.byteLength(currentPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid current password",
      });
    }

    if (
      newPassword.length < 8 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Password must have at least 8 characters and at most 72 UTF-8 bytes",
      });
    }

    if (
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^A-Za-z0-9\s]/.test(newPassword)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Use uppercase, lowercase, number and special character",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    const user = await User.findOne({
      _id: req.user._id,
      isActive: true,
    }).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    const samePassword = await bcrypt.compare(
      newPassword,
      user.password
    );

    if (samePassword) {
      return res.status(400).json({
        success: false,
        message:
          "New password must differ from current password",
      });
    }

    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    );

    const result = await User.updateOne(
      {
        _id: user._id,
        isActive: true,
        password: user.password,
      },
      {
        $set: {
          password: hashedPassword,
        },
        $inc: {
          tokenVersion: 1,
        },
      }
    );

    if (!result.modifiedCount) {
      return res.status(409).json({
        success: false,
        message: "Password changed. Please try again.",
      });
    }

    /* REVOKE EXISTING SOCKET SESSIONS */

    try {
      const { getIO } = require("../sockets/socket");

      getIO()
        .in(`user:${user._id}`)
        .disconnectSockets(true);

    } catch (socketError) {
      console.error(
        "Session disconnect error:",
        socketError.name
      );
    }

    return res.json({
      success: true,
      message: "Password changed. Please sign in again.",
    });

  } catch (error) {
    console.error(
      "Change password:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to change password",
    });
  }
};

