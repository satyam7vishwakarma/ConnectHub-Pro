const secureMessageDelivery = require("../utils/secureMessageDelivery");
const mongoose = require("mongoose");
const { randomUUID } = require("crypto");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");

const {
  supabase,
  bucketName,
} = require("../config/supabase");

const { getIO } = require("../sockets/socket");

/* ==========================================
   SUPPORTED FILE TYPES
========================================== */

const extensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
  "text/plain": "txt",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
    "xlsx",
};

/* BASIC FILE SIGNATURE VALIDATION */

const validateFile = (file) => {
  const buffer = file.buffer;
  const mime = file.mimetype;

  const hex = buffer.subarray(0, 8).toString("hex");
  const start = buffer.subarray(0, 12).toString("ascii");

  switch (mime) {
    case "image/jpeg":
      return hex.startsWith("ffd8ff");

    case "image/png":
      return hex.startsWith("89504e470d0a1a0a");

    case "image/gif":
      return (
        start.startsWith("GIF87a") ||
        start.startsWith("GIF89a")
      );

    case "image/webp":
      return (
        start.startsWith("RIFF") &&
        start.slice(8, 12) === "WEBP"
      );

    case "application/pdf":
      return start.startsWith("%PDF-");

    case "application/msword":
      return hex.startsWith("d0cf11e0a1b11ae1");

    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      return hex.startsWith("504b0304");

    case "text/plain":
      return !buffer.includes(0);

    default:
      return false;
  }
};

/* ==========================================
   CHECK CONVERSATION MEMBERSHIP
========================================== */

exports.checkAttachmentAccess = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation = await Conversation.exists({
      _id: id,
      members: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/* ==========================================
   SEND ATTACHMENT
========================================== */

exports.sendAttachment = async (req, res) => {
  const originalJson = res.json.bind(res);

  res.json = (payload) => {
    if (
      payload?.success &&
      payload.message &&
      typeof payload.message === "object"
    ) {
      const message = payload.message.toObject
        ? payload.message.toObject()
        : { ...payload.message };

      delete message.__v;

      if (message.isDeleted) {
        message.content = "";
        message.attachment = null;
      } else if (message.attachment) {
        message.attachment = {
          ...message.attachment,
        };

        delete message.attachment.publicId;
      }

      return originalJson({
        ...payload,
        message,
      });
    }

    return originalJson(payload);
  };

  let storagePath = null;
  let transactionStarted = false;
  let committed = false;

  try {
    const { id } = req.params;
    const file = req.file;

    const content = req.body.content || "";
    const clientMessageId = req.body.clientMessageId;

    if (
      typeof content !== "string" ||
      content.trim().length > 5000 ||
      typeof clientMessageId !== "string" ||
      !clientMessageId.trim() ||
      clientMessageId.length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid message details",
      });
    }

    if (!file || !validateFile(file)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or unsupported file",
      });
    }

    const existing = await Message.findOne({
      conversation: id,
      sender: req.user._id,
      clientMessageId,
    }).select("-__v");

    if (existing) {
      return res.status(200).json({
        success: true,
        message: existing,
      });
    }

    const extension = extensions[file.mimetype];

    const fileName =
      file.originalname
        .replace(/[^a-zA-Z0-9._ -]/g, "_")
        .slice(0, 150) || `attachment.${extension}`;

    const messageId = new mongoose.Types.ObjectId();

    storagePath =
      `conversations/${id}/${randomUUID()}.${extension}`;

    /* UPLOAD TO PRIVATE SUPABASE BUCKET */

    const { error: uploadError } =
      await supabase.storage
        .from(bucketName)
        .upload(storagePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

    if (uploadError) {
      throw new Error("Storage upload failed");
    }

    let savedMessage;
    let memberIds = [];

    /* SAVE MESSAGE AND CONVERSATION ATOMICALLY */

    transactionStarted = true;

    await mongoose.connection.transaction(
      async (session) => {
        const conversation =
          await Conversation.findOne({
            _id: id,
            members: req.user._id,
          }).session(session);

        if (!conversation) {
          const error = new Error(
            "Conversation access denied"
          );
          error.statusCode = 404;
          throw error;
        }

        const [message] = await Message.create(
          [
            {
              _id: messageId,

              conversation: id,

              sender: req.user._id,

              content: content.trim(),

              type: file.mimetype.startsWith("image/")
                ? "image"
                : "file",

              attachment: {
                url: `/api/conversations/${id}/attachments/${messageId}`,

                publicId: storagePath,

                fileName,

                mimeType: file.mimetype,

                size: file.size,
              },

              clientMessageId,

              readBy: [
                {
                  user: req.user._id,
                  readAt: new Date(),
                },
              ],
            },
          ],
          { session }
        );

        conversation.lastMessage = message._id;
        conversation.lastMessageAt = message.createdAt;

        await conversation.save({ session });

        savedMessage = message;

        memberIds = conversation.members.map(String);
      }
    );

    committed = true;

    const message = savedMessage.toObject();

    delete message.__v;
    delete message.attachment.publicId;

    /* SECURE REAL-TIME DELIVERY */

    await secureMessageDelivery(
      id,
      "message:new",
      message
    );

    return res.status(201).json({
      success: true,
      message,
    });

  } catch (error) {
    /* HANDLE RETRIED REQUESTS */

    if (error.code === 11000) {
      const existing = await Message.findOne({
        conversation: req.params.id,
        sender: req.user._id,
        clientMessageId: req.body.clientMessageId,
      }).select("-__v -attachment.publicId");

      if (existing) {
        if (storagePath) {
          await supabase.storage
            .from(bucketName)
            .remove([storagePath]);
        }

        return res.status(200).json({
          success: true,
          message: existing,
        });
      }
    }

    /* CLEAN UP FAILED UPLOADS */

    if (
      storagePath &&
      !committed &&
      !transactionStarted
    ) {
      try {
        await supabase.storage
          .from(bucketName)
          .remove([storagePath]);
      } catch {
        console.error("Attachment cleanup failed");
      }
    }

    console.error(
      "Send attachment error:",
      error.name
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Failed to send attachment",
    });
  }
};

/* ==========================================
   SECURE ATTACHMENT DOWNLOAD
========================================== */

exports.downloadAttachment = async (req, res) => {
  try {
    const { id, messageId } = req.params;

    if (!mongoose.isValidObjectId(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attachment ID",
      });
    }

    const message = await Message.findOne({
      _id: messageId,
      conversation: id,
      type: { $in: ["image", "file"] },
      isDeleted: false,
    }).lean();

    if (!message?.attachment?.publicId) {
      return res.status(404).json({
        success: false,
        message: "Attachment not found",
      });
    }

    const storageKey = message.attachment.publicId;

    const expectedPrefix =
      `conversations/${message.conversation}/`;

    const objectName = storageKey.startsWith(expectedPrefix)
      ? storageKey.slice(expectedPrefix.length)
      : "";

    if (
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.[a-z0-9]{1,8}$/i.test(objectName)
    ) {
      return res.status(404).json({
        success: false,
        message: "Invalid attachment",
      });
    }

    const { data, error } =
      await supabase.storage
        .from(bucketName)
        .download(message.attachment.publicId);

    if (error || !data) {
      return res.status(404).json({
        success: false,
        message: "File unavailable",
      });
    }

    const stillMember = await Conversation.exists({
      _id: id,
      members: req.user._id,
    });

    if (!stillMember) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const buffer = Buffer.from(
      await data.arrayBuffer()
    );

    const available = await Message.exists({
      _id: messageId,
      conversation: id,
      isDeleted: false,
      "attachment.publicId": storageKey,
    });

    const authorized = await Conversation.exists({
      _id: id,
      members: req.user._id,
    });

    if (!available || !authorized) {
      return res.status(404).json({
        success: false,
        message: "Attachment unavailable",
      });
    }

    if (buffer.length > 10 * 1024 * 1024) {
      return res.status(413).json({
        success: false,
        message: "Attachment exceeds size limit",
      });
    }

    res.setHeader(
      "Cache-Control",
      "private, no-store"
    );

    res.setHeader(
      "X-Content-Type-Options",
      "nosniff"
    );

    res.attachment(
      message.attachment.fileName || "attachment"
    );

    res.setHeader(
      "Content-Type",
      message.attachment.mimeType ||
        "application/octet-stream"
    );

    return res.send(buffer);

  } catch (error) {
    console.error(
      "Download attachment error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Failed to download attachment",
    });
  }
};
