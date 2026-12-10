
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      immutable: true,
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    content: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },

    type: {
      type: String,
      enum: ["text", "image", "file"],
      default: "text",
    },

    attachment: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
      fileName: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      size: { type: Number, min: 0, default: 0 },
    },

    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    readBy: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        readAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    clientMessageId: {
      type: String,
      required: true,
      maxlength: 100,
      immutable: true,
    },

    isEdited: {
      type: Boolean,
      default: false,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.pre("validate", function () {
  if (this.type === "text" && !this.content?.trim()) {
    throw new Error("Message content required");
  }

  if (
    this.type !== "text" &&
    !this.attachment?.url
  ) {
    throw new Error("Attachment required");
  }
});

messageSchema.index({
  conversation: 1,
  createdAt: -1,
  _id: -1,
});

messageSchema.index(
  {
    conversation: 1,
    sender: 1,
    clientMessageId: 1,
  },
  {
    unique: true,
  }
);

module.exports = mongoose.model(
  "Message",
  messageSchema
);
