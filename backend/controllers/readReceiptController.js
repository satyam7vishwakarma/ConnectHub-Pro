
const mongoose = require("mongoose");

const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

const { getIO } = require("../sockets/socket");

/* ==========================================
   MARK MESSAGES AS READ
========================================== */

exports.markMessagesAsRead = async (
  req,
  res
) => {
  try {
    const { id } = req.params;

    const { messageId } = req.body || {};

    const userId = req.user._id;

    if (
      !mongoose.isValidObjectId(id) ||
      typeof messageId !== "string" ||
      !mongoose.isValidObjectId(messageId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation or message ID",
      });
    }

    /* VERIFY CONVERSATION MEMBERSHIP */

    const conversation =
      await Conversation.findOne({
        _id: id,
        members: userId,
      })
        .select("members")
        .lean();

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    /* VERIFY MESSAGE CURSOR */

    const throughMessage =
      await Message.findOne({
        _id: messageId,
        conversation: conversation._id,
      })
        .select("_id createdAt")
        .lean();

    if (!throughMessage) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    const readAt = new Date();

    /* UPDATE UNREAD INCOMING MESSAGES */

    const result = await Message.updateMany(
      {
        conversation: conversation._id,

        sender: {
          $ne: userId,
        },

        "readBy.user": {
          $ne: userId,
        },

        $or: [
          {
            createdAt: {
              $lt: throughMessage.createdAt,
            },
          },
          {
            createdAt:
              throughMessage.createdAt,

            _id: {
              $lte: throughMessage._id,
            },
          },
        ],
      },

      {
        $push: {
          readBy: {
            user: userId,
            readAt,
          },
        },
      }
    );

    const receipt = {
      conversationId:
        conversation._id.toString(),

      userId: userId.toString(),

      messageId:
        throughMessage._id.toString(),

      throughCreatedAt:
        throughMessage.createdAt,

      readAt,

      modifiedCount:
        result.modifiedCount,
    };

    /* REAL-TIME READ RECEIPT */

    try {
      const activeMembers = await User.find({
        _id: {
          $in: conversation.members,
        },

        isActive: true,
      })
        .select("_id")
        .lean();

      const rooms = activeMembers.map(
        (member) => `user:${member._id}`
      );

      if (rooms.length) {
        getIO()
          .to(rooms)
          .emit("message:read", receipt);
      }

    } catch (socketError) {
      console.error(
        "Read receipt socket error:",
        socketError.name
      );
    }

    return res.status(200).json({
      success: true,

      message: "Messages marked as read",

      receipt,
    });

  } catch (error) {
    console.error(
      "Read receipt error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Failed to mark messages as read",
    });
  }
};
