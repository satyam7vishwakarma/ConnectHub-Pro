
const multer = require("multer");

const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
    fields: 0,
  },

  fileFilter: (req, file, cb) => {
    if (!allowedTypes.has(file.mimetype)) {
      return cb(
        new Error("Only JPG, PNG and WebP images are allowed")
      );
    }

    cb(null, true);
  },
});

exports.uploadAvatar = (req, res, next) => {
  upload.single("avatar")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Profile photo must be less than 2 MB"
            : error.message,
      });
    }

    if (!req.file || !req.file.size) {
      return res.status(400).json({
        success: false,
        message: "Please select a profile photo",
      });
    }

    next();
  });
};
