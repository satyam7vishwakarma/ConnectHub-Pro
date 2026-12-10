
const mongoose = require("mongoose");

const User = require("../models/User");
const Conversation = require("../models/Conversation");
require("../models/Message");

const populateConversation = (query) => {
  return query
    .select("-privateKey -__v")
    .populate(
      "members",
      "name username avatar bio status lastSeen"
    )
    .populate({
      path: "lastMessage",
      select:
        "content sender type createdAt isDeleted",
    });
};

/* ==========================================
   CREATE PRIVATE CONVERSATION
========================================== */

exports.createPrivateConversation = async (
  req,
  res
) => {
  try {
    const { userId } = req.body || {};

    if (
      typeof userId !== "string" ||
      !mongoose.isValidObjectId(userId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const currentUserId = req.user._id.toString();

    const targetUserId =
      new mongoose.Types.ObjectId(userId).toString();

    if (currentUserId === targetUserId) {
      return res.status(400).json({
        success: false,
        message: "Cannot start a chat with yourself",
      });
    }

    const targetUser = await User.findOne({
      _id: targetUserId,
      isActive: true,
    }).select("_id");

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const members = [
      currentUserId,
      targetUserId,
    ].sort();

    const privateKey = members.join(":");

    let conversation = await populateConversation(
      Conversation.findOne({
        type: "private",
        privateKey,
        members: { $all: members },
      })
    );

    if (conversation) {
      return res.status(200).json({
        success: true,
        message: "Conversation already exists",
        conversation,
      });
    }

    try {
      conversation = await Conversation.create({
        type: "private",
        members,
        privateKey,
        createdBy: req.user._id,
        lastMessageAt: new Date(),
      });

    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      conversation = await populateConversation(
        Conversation.findOne({
          type: "private",
          privateKey,
          members: { $all: members },
        })
      );

      if (!conversation) {
        throw error;
      }

      return res.status(200).json({
        success: true,
        message: "Conversation already exists",
        conversation,
      });
    }

    conversation = await populateConversation(
      Conversation.findById(conversation._id)
    );

    return res.status(201).json({
      success: true,
      message: "Conversation created successfully",
      conversation,
    });

  } catch (error) {
    console.error(
      "Create conversation error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Failed to create conversation",
    });
  }
};

/* ==========================================
   GET MY CONVERSATIONS
========================================== */

exports.getConversations = async (req, res) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 30);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      page > 10000 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination",
      });
    }

    const filter = {
      members: req.user._id,
    };

    const [conversations, total] =
      await Promise.all([
        populateConversation(
          Conversation.find(filter)
        )
          .sort({
            lastMessageAt: -1,
            _id: -1,
          })
          .skip((page - 1) * limit)
          .limit(limit),

        Conversation.countDocuments(filter),
      ]);

    return res.status(200).json({
      success: true,
      conversations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error(
      "Get conversations error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
    });
  }
};

/* ==========================================
   GET SINGLE CONVERSATION
========================================== */

exports.getConversationById = async (
  req,
  res
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation =
      await populateConversation(
        Conversation.findOne({
          _id: id,
          members: req.user._id,
        })
      );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    return res.status(200).json({
      success: true,
      conversation,
    });

  } catch (error) {
    console.error(
      "Get conversation error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversation",
    });
  }
};
