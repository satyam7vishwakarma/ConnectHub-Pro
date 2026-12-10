const secureMessageDelivery = require("../utils/secureMessageDelivery");

const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

const { getIO } = require("../sockets/socket");

/* ==========================================
   ERROR HELPER
========================================== */

const createError = (message, statusCode) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
};

/* ==========================================
   FORMAT MESSAGE
========================================== */

const formatMessage = (document) => {
  const message = document.toObject
    ? document.toObject()
    : document;

  const attachment = message.attachment;

  return {
    _id: String(message._id),

    conversation: String(message.conversation),

    sender: String(message.sender),

    content: message.isDeleted
      ? ""
      : message.content,

    type: message.type,

    attachment:
      message.isDeleted || message.type === "text"
        ? null
        : {
            url: attachment?.url || "",
            fileName: attachment?.fileName || "",
            mimeType: attachment?.mimeType || "",
            size: attachment?.size || 0,
          },

    replyTo: message.replyTo
      ? String(message.replyTo)
      : null,

    readBy: (message.readBy || []).map(
      (receipt) => ({
        user: String(receipt.user),
        readAt: receipt.readAt,
      })
    ),

    clientMessageId: message.clientMessageId,

    isEdited: message.isEdited,

    isDeleted: message.isDeleted,

    createdAt: message.createdAt,

    updatedAt: message.updatedAt,
  };
};

/* ==========================================
   REAL-TIME MESSAGE EVENT
========================================== */

const broadcastMessage = secureMessageDelivery;

/* ==========================================
   REPLY TO MESSAGE
========================================== */

exports.replyToMessage = async (req, res) => {
  try {
    const { id, messageId } = req.params;

    const {
      content,
      clientMessageId,
    } = req.body;

    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(messageId)
    ) {
      throw createError("Invalid message ID", 400);
    }

    if (
      typeof content !== "string" ||
      !content.trim() ||
      content.trim().length > 5000
    ) {
      throw createError(
        "Message must contain 1 to 5000 characters",
        400
      );
    }

    if (
      typeof clientMessageId !== "string" ||
      !clientMessageId.trim() ||
      clientMessageId.length > 100
    ) {
      throw createError(
        "Invalid client message ID",
        400
      );
    }

    let savedMessage;
    let duplicate = false;

    await mongoose.connection.transaction(
      async (session) => {
        duplicate = false;

        const conversation =
          await Conversation.findOne({
            _id: id,
            members: req.user._id,
          }).session(session);

        if (!conversation) {
          throw createError(
            "Conversation not found",
            404
          );
        }

        const existing =
          await Message.findOne({
            conversation: id,
            sender: req.user._id,
            clientMessageId,
          }).session(session);

        if (existing) {
          if (
            existing.isDeleted ||
            existing.type !== "text" ||
            String(existing.replyTo) !== String(messageId) ||
            existing.content !== content.trim()
          ) {
            throw createError(
              "Message ID already used",
              409
            );
          }

          savedMessage = existing;
          duplicate = true;
          return;
        }

        const originalMessage =
          await Message.findOne({
            _id: messageId,
            conversation: id,
            isDeleted: false,
          }).session(session);

        if (!originalMessage) {
          throw createError(
            "Original message is unavailable",
            404
          );
        }

        const [message] = await Message.create(
          [
            {
              conversation: id,

              sender: req.user._id,

              content: content.trim(),

              type: "text",

              replyTo: originalMessage._id,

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

        conversation.lastMessageAt =
          message.createdAt;

        await conversation.save({ session });

        savedMessage = message;
      }
    );

    const message = formatMessage(savedMessage);

    if (!duplicate) {
      await broadcastMessage(
        id,
        "message:new",
        message
      );
    }

    return res.status(duplicate ? 200 : 201).json({
      success: true,
      message,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Retry this message",
      });
    }

    console.error(
      "Reply message error:",
      error.name
    );

    return res.status(
      error.statusCode || 500
    ).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Failed to reply to message",
    });
  }
};

/* ==========================================
   EDIT OR DELETE MESSAGE
========================================== */

const modifyMessage = async (
  req,
  res,
  action
) => {
  try {
    const { id, messageId } = req.params;

    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(messageId)
    ) {
      throw createError(
        "Invalid message ID",
        400
      );
    }

    const content = req.body?.content;

    if (
      action === "edit" &&
      (
        typeof content !== "string" ||
        !content.trim() ||
        content.trim().length > 5000
      )
    ) {
      throw createError(
        "Message must contain 1 to 5000 characters",
        400
      );
    }

    let updatedMessage;

    await mongoose.connection.transaction(
      async (session) => {
        const conversation =
          await Conversation.findOne({
            _id: id,
            members: req.user._id,
          }).session(session);

        if (!conversation) {
          throw createError(
            "Conversation not found",
            404
          );
        }

        const message =
          await Message.findOne({
            _id: messageId,
            conversation: id,
          }).session(session);

        if (!message) {
          throw createError(
            "Message not found",
            404
          );
        }

        if (
          String(message.sender) !==
          String(req.user._id)
        ) {
          throw createError(
            "You can only modify your own messages",
            403
          );
        }

        if (message.isDeleted) {
          if (action === "delete") {
            updatedMessage = message;
            return;
          }

          throw createError(
            "This message was deleted",
            400
          );
        }

        let changes;

        if (action === "edit") {
          if (message.type !== "text") {
            throw createError(
              "Only text messages can be edited",
              400
            );
          }

          changes = {
            content: content.trim(),
            isEdited: true,
          };

        } else {
          changes = {
            content: "",
            isDeleted: true,
            isEdited: false,
            replyTo: null,
          };
        }

        updatedMessage =
          await Message.findOneAndUpdate(
            {
              _id: messageId,
              conversation: id,
              sender: req.user._id,
              isDeleted: false,
            },
            {
              $set: changes,
            },
            {
              returnDocument: "after",
              runValidators: true,
              session,
            }
          );

        if (!updatedMessage) {
          throw createError(
            "Message has changed. Please retry.",
            409
          );
        }

        // Serialize changes against concurrent
        // conversation membership updates.

        await Conversation.updateOne(
          {
            _id: id,
            members: req.user._id,
          },
          {
            $currentDate: {
              updatedAt: true,
            },
          },
          { session }
        );
      }
    );

    const message =
      formatMessage(updatedMessage);

    await broadcastMessage(
      id,
      "message:updated",
      message
    );

    return res.status(200).json({
      success: true,
      message,
    });

  } catch (error) {
    console.error(
      "Message modification error:",
      error.name
    );

    return res.status(
      error.statusCode || 500
    ).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Failed to modify message",
    });
  }
};

/* ==========================================
   EDIT MESSAGE
========================================== */

exports.editMessage = (req, res) => {
  return modifyMessage(req, res, "edit");
};

/* ==========================================
   DELETE MESSAGE
========================================== */

exports.deleteMessage = (req, res) => {
  return modifyMessage(req, res, "delete");
};

