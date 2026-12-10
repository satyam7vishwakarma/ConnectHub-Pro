const multer = require("multer");

const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 3,
    fieldSize: 20000,
    parts: 4,
  },

  fileFilter: (req, file, cb) => {
    if (!allowedTypes.has(file.mimetype)) {
      return cb(
        new Error("This file type is not supported")
      );
    }

    cb(null, true);
  },
});

exports.uploadAttachment = (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Maximum file size is 10 MB"
            : error.message,
      });
    }

    if (!req.file || !req.file.size) {
      return res.status(400).json({
        success: false,
        message: "Please select a file",
      });
    }

    next();
  });
};