
const mongoose = require("mongoose");

const User = require("../models/User");
const Conversation = require("../models/Conversation");

const { getIO } = require("../sockets/socket");

/* ==========================================
   POPULATE GROUP DETAILS
========================================== */

const populateGroup = (query) =>
  query
    .select("-privateKey -__v")
    .populate(
      "members",
      "name username avatar bio status lastSeen"
    )
    .populate({
      path: "lastMessage",
      select: "content sender type createdAt isDeleted",
    });

/* ==========================================
   CREATE GROUP
========================================== */

exports.createGroup = async (req, res) => {
  try {
    const { name, memberIds } = req.body || {};

    const currentUserId =
      req.user._id.toString();

    /* VALIDATE GROUP NAME */

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Group name must contain 2-100 characters",
      });
    }

    /* VALIDATE MEMBERS */

    if (
      !Array.isArray(memberIds) ||
      memberIds.length < 1 ||
      memberIds.length > 99
    ) {
      return res.status(400).json({
        success: false,
        message: "Select between 1 and 99 members",
      });
    }

    const invalidMember = memberIds.some(
      (id) =>
        typeof id !== "string" ||
        !mongoose.isValidObjectId(id)
    );

    if (invalidMember) {
      return res.status(400).json({
        success: false,
        message: "Invalid member ID",
      });
    }

    /* REMOVE DUPLICATES */

    const selectedMembers = [
      ...new Set(
        memberIds.map((id) =>
          new mongoose.Types.ObjectId(id).toString()
        )
      ),
    ].filter(
      (id) => id !== currentUserId
    );

    if (!selectedMembers.length) {
      return res.status(400).json({
        success: false,
        message: "Select at least one other member",
      });
    }

    /* VERIFY ACTIVE USERS */

    const users = await User.find({
      _id: {
        $in: selectedMembers,
      },

      isActive: true,
    })
      .select("_id")
      .lean();

    if (
      users.length !== selectedMembers.length
    ) {
      return res.status(400).json({
        success: false,
        message:
          "One or more selected users are unavailable",
      });
    }

    /* CREATE GROUP CONVERSATION */

    const group = await Conversation.create({
      type: "group",

      name: name.trim(),

      members: [
        currentUserId,
        ...selectedMembers,
      ],

      admins: [currentUserId],

      createdBy: currentUserId,

      lastMessageAt: new Date(),
    });

    const conversation = await populateGroup(
      Conversation.findById(group._id)
    );

    /* REAL-TIME GROUP NOTIFICATION */

    try {
      const rooms = group.members.map(
        (memberId) => `user:${memberId}`
      );

      getIO()
        .to(rooms)
        .emit("conversation:updated", {
          conversationId:
            group._id.toString(),
        });

    } catch (socketError) {
      console.error(
        "Group notification error:",
        socketError.name
      );
    }

    return res.status(201).json({
      success: true,

      message: "Group created successfully",

      conversation,
    });

  } catch (error) {
    console.error(
      "Create group error:",
      error.name
    );

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid group details",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create group",
    });
  }
};
