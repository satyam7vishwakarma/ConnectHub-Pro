
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

/* ==========================================
   GET UNREAD MESSAGE COUNTS
========================================== */

exports.getUnreadCounts = async (req, res) => {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find({
      members: userId,
    })
      .select("_id")
      .lean();

    const conversationIds = conversations.map(
      (conversation) => conversation._id
    );

    if (!conversationIds.length) {
      return res.status(200).json({
        success: true,
        totalUnread: 0,
        unreadConversations: 0,
        counts: [],
      });
    }

    const unreadMessages = await Message.aggregate([
      {
        $match: {
          conversation: {
            $in: conversationIds,
          },

          sender: {
            $ne: userId,
          },

          isDeleted: false,

          "readBy.user": {
            $ne: userId,
          },
        },
      },

      {
        $group: {
          _id: "$conversation",

          unreadCount: {
            $sum: 1,
          },
        },
      },

      // Recheck conversation membership.

      {
        $lookup: {
          from: Conversation.collection.name,

          localField: "_id",

          foreignField: "_id",

          as: "conversationData",
        },
      },

      {
        $match: {
          "conversationData.members": userId,
        },
      },

      {
        $project: {
          _id: 0,

          conversationId: {
            $toString: "$_id",
          },

          unreadCount: 1,
        },
      },

      {
        $sort: {
          unreadCount: -1,
        },
      },
    ]).option({
      maxTimeMS: 10000,
    });

    const totalUnread = unreadMessages.reduce(
      (total, conversation) =>
        total + conversation.unreadCount,
      0
    );

    return res.status(200).json({
      success: true,

      totalUnread,

      unreadConversations:
        unreadMessages.length,

      counts: unreadMessages,
    });

  } catch (error) {
    console.error(
      "Unread message count error:",
      error.name
    );

    return res.status(500).json({
      success: false,

      message:
        "Unable to load unread message counts",
    });
  }
};
