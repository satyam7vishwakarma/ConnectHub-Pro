
const mongoose = require("mongoose");

const User = require("../models/User");
const Conversation = require("../models/Conversation");

const { getIO } = require("../sockets/socket");

exports.manageGroup = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      action,
      name,
      memberId,
      memberIds,
    } = req.body || {};

    const currentUserId = req.user._id.toString();

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID",
      });
    }

    const allowedActions = [
      "rename",
      "add",
      "remove",
      "promote",
      "leave",
    ];

    if (!allowedActions.includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group action",
      });
    }

    const group = await Conversation.findOne({
      _id: id,
      type: "group",
      members: req.user._id,
    }).lean();

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found",
      });
    }

    const oldMembers = group.members.map(String);

    let members = [...oldMembers];
    let admins = group.admins.map(String);
    let groupName = group.name;

    const isAdmin = admins.includes(currentUserId);

    if (action !== "leave" && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only group admins can perform this action",
      });
    }

    /* RENAME GROUP */

    if (action === "rename") {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Group name must contain 2-100 characters",
        });
      }

      groupName = name.trim();
    }

    /* ADD MEMBERS */

    if (action === "add") {
      if (
        !Array.isArray(memberIds) ||
        memberIds.length < 1 ||
        memberIds.length > 99 ||
        memberIds.some(
          (value) =>
            typeof value !== "string" ||
            !mongoose.isValidObjectId(value)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid member selection",
        });
      }

      const newMembers = [
        ...new Set(
          memberIds.map((value) =>
            new mongoose.Types.ObjectId(value).toString()
          )
        ),
      ].filter((value) => !members.includes(value));

      if (members.length + newMembers.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Maximum 100 members allowed",
        });
      }

      const activeUsers = await User.countDocuments({
        _id: { $in: newMembers },
        isActive: true,
      });

      if (activeUsers !== newMembers.length) {
        return res.status(400).json({
          success: false,
          message: "One or more users are unavailable",
        });
      }

      members = [...members, ...newMembers];
    }

    /* REMOVE OR PROMOTE MEMBER */

    if (action === "remove" || action === "promote") {
      if (
        typeof memberId !== "string" ||
        !mongoose.isValidObjectId(memberId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid member ID",
        });
      }

      const targetId =
        new mongoose.Types.ObjectId(memberId).toString();

      if (!members.includes(targetId)) {
        return res.status(404).json({
          success: false,
          message: "Member not found",
        });
      }

      if (action === "promote") {
        const activeUser = await User.exists({
          _id: targetId,
          isActive: true,
        });

        if (!activeUser) {
          return res.status(400).json({
            success: false,
            message: "User is unavailable",
          });
        }

        admins = [...new Set([...admins, targetId])];
      }

      if (action === "remove") {
        if (targetId === currentUserId) {
          return res.status(400).json({
            success: false,
            message: "Use Leave Group to remove yourself",
          });
        }

        if (admins.includes(targetId)) {
          return res.status(403).json({
            success: false,
            message: "Other group admins cannot be removed",
          });
        }

        members = members.filter(
          (value) => value !== targetId
        );
      }
    }

    /* LEAVE GROUP */

    if (action === "leave") {
      members = members.filter(
        (value) => value !== currentUserId
      );

      admins = admins.filter(
        (value) => value !== currentUserId
      );

      if (admins.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Promote another member to admin before leaving",
        });
      }
    }

    /* GROUP VALIDATION */

    if (members.length < 2) {
      return res.status(400).json({
        success: false,
        message: "A group must contain at least two members",
      });
    }

    /* ATOMIC MEMBERSHIP UPDATE */

    const updatedGroup =
      await Conversation.findOneAndUpdate(
        {
          _id: group._id,
          type: "group",
          members: group.members,
          admins: group.admins,
          name: group.name,
        },
        {
          $set: {
            name: groupName,
            members,
            admins,
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        }
      )
        .select("-privateKey -__v")
        .populate(
          "members",
          "name username avatar bio status lastSeen"
        )
        .populate({
          path: "lastMessage",
          select: "content sender type createdAt isDeleted",
        });

    if (!updatedGroup) {
      return res.status(409).json({
        success: false,
        message: "Group changed. Refresh and try again.",
      });
    }

    /* REAL-TIME GROUP UPDATES */

    try {
      const io = getIO();

      const removedMembers = oldMembers.filter(
        (value) => !members.includes(value)
      );

      if (members.length) {
        io.to(
          members.map((value) => `user:${value}`)
        ).emit("conversation:updated", {
          conversationId: id,
        });
      }

      if (removedMembers.length) {
        io.to(
          removedMembers.map(
            (value) => `user:${value}`
          )
        ).emit("conversation:removed", {
          conversationId: id,
        });
      }

    } catch (socketError) {
      console.error(
        "Group socket error:",
        socketError.name
      );
    }

    const messages = {
      rename: "Group renamed successfully",
      add: "Members added successfully",
      remove: "Member removed successfully",
      promote: "Member promoted to admin",
      leave: "You left the group",
    };

    return res.status(200).json({
      success: true,
      message: messages[action],
      left: action === "leave",
      conversation:
        action === "leave" ? null : updatedGroup,
    });

  } catch (error) {
    console.error(
      "Group management error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Failed to update group",
    });
  }
};
