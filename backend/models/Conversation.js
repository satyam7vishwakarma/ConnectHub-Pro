
const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["private", "group"],
      default: "private",
      required: true,
    },

    name: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    avatar: {
      type: String,
      default: "",
    },

    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    admins: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    privateKey: {
      type: String,
      immutable: true,
    },

    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.pre("validate", function () {
  const ids = this.members.map(String);

  if (new Set(ids).size !== ids.length) {
    throw new Error("Duplicate conversation members");
  }

  if (this.type === "private") {
    if (ids.length !== 2) {
      throw new Error(
        "Private conversation requires two members"
      );
    }

    this.privateKey = [...ids].sort().join(":");
  }

  if (this.type === "group") {
    if (ids.length < 2 || ids.length > 100) {
      throw new Error("Invalid group size");
    }

    if (!this.name?.trim()) {
      throw new Error("Group name required");
    }

    if (
      !this.admins.length ||
      this.admins.some((id) => !ids.includes(String(id)))
    ) {
      throw new Error("Invalid group administrators");
    }
  }
});

conversationSchema.index(
  { privateKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: "private",
    },
  }
);

conversationSchema.index({
  members: 1,
  lastMessageAt: -1,
});

module.exports = mongoose.model(
  "Conversation",
  conversationSchema
);
