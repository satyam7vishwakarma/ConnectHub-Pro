const secureMessageDelivery = require("../utils/secureMessageDelivery");

const mongoose = require("mongoose");

const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

const { getIO } = require("../sockets/socket");

/* ==========================================
   MESSAGE RESPONSE
========================================== */

const formatMessage = (message) => ({
  _id: message._id,
  conversation: message.conversation,
  sender: message.sender,
  content: message.isDeleted ? "" : message.content,
  type: message.type,
  attachment: message.isDeleted
    ? null
    : message.attachment,
  replyTo: message.replyTo,
  readBy: message.readBy,
  clientMessageId: message.clientMessageId,
  isEdited: message.isEdited,
  isDeleted: message.isDeleted,
  createdAt: message.createdAt,
  updatedAt: message.updatedAt,
});

/* ==========================================
   GET MESSAGE HISTORY
========================================== */

exports.getMessages = async (req, res) => {
  try {
    const { id } = req.params;

    const limit = Number(req.query.limit || 50);
    const before = req.query.before;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid message limit",
      });
    }

    const conversation = await Conversation.findOne({
      _id: id,
      members: req.user._id,
    }).select("_id");

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const filter = {
      conversation: conversation._id,
    };

    if (before) {
      if (
        typeof before !== "string" ||
        !mongoose.isValidObjectId(before)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid message cursor",
        });
      }

      const cursor = await Message.findOne({
        _id: before,
        conversation: conversation._id,
      }).select("createdAt");

      if (!cursor) {
        return res.status(400).json({
          success: false,
          message: "Message cursor not found",
        });
      }

      filter.$or = [
        {
          createdAt: {
            $lt: cursor.createdAt,
          },
        },
        {
          createdAt: cursor.createdAt,
          _id: {
            $lt: cursor._id,
          },
        },
      ];
    }

    const messages = await Message.find(filter)
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .limit(limit + 1)
      .lean();

    const hasMore = messages.length > limit;

    const result = messages
      .slice(0, limit)
      .reverse();

    return res.status(200).json({
      success: true,

      messages: result.map(formatMessage),

      pagination: {
        hasMore,

        nextCursor:
          hasMore && result.length
            ? result[0]._id
            : null,
      },
    });

  } catch (error) {
    console.error(
      "Get messages error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch messages",
    });
  }
};

/* ==========================================
   SEND TEXT MESSAGE
========================================== */

exports.sendMessage = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      content,
      clientMessageId,
    } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    if (
      typeof content !== "string" ||
      !content.trim() ||
      content.trim().length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "Message must contain 1-5000 characters",
      });
    }

    if (
      typeof clientMessageId !== "string" ||
      !/^[a-zA-Z0-9_-]{8,100}$/.test(clientMessageId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid client message ID",
      });
    }

    const conversation = await Conversation.findOne({
      _id: id,
      members: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const cleanContent = content.trim();

    const messageFilter = {
      conversation: conversation._id,
      sender: req.user._id,
      clientMessageId,
    };

    let message = await Message.findOne(
      messageFilter
    );

    let duplicate = Boolean(message);

    if (!message) {
      try {
        message = await Message.create({
          ...messageFilter,

          content: cleanContent,

          type: "text",

          readBy: [
            {
              user: req.user._id,
              readAt: new Date(),
            },
          ],
        });

      } catch (error) {
        if (error.code !== 11000) {
          throw error;
        }

        message = await Message.findOne(
          messageFilter
        );

        if (!message) {
          throw error;
        }

        duplicate = true;
      }
    }

    if (
      duplicate &&
      message.content !== cleanContent
    ) {
      return res.status(409).json({
        success: false,
        message: "Message ID already used",
      });
    }

    /* UPDATE CONVERSATION PREVIEW */

    await Conversation.updateOne(
      {
        _id: conversation._id,

        $or: [
          {
            lastMessage: null,
          },
          {
            lastMessageAt: {
              $lt: message.createdAt,
            },
          },
          {
            lastMessageAt: message.createdAt,
            lastMessage: {
              $lt: message._id,
            },
          },
        ],
      },

      {
        $set: {
          lastMessage: message._id,
          lastMessageAt: message.createdAt,
        },
      }
    );

    const responseMessage =
      formatMessage(message);

    /* SECURE REAL-TIME DELIVERY */

    if (!duplicate) {
      await secureMessageDelivery(
        conversation._id,
        "message:new",
        responseMessage
      );
    }

    return res.status(duplicate ? 200 : 201).json({
      success: true,

      message: responseMessage,

      duplicate,
    });

  } catch (error) {
    console.error(
      "Send message error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Failed to send message",
    });
  }
};

