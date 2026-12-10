const Conversation = require("../models/Conversation");

const {
  verifyToken,
} = require("../middleware/authMiddleware");

const {
  getIO,
} = require("../sockets/socket");

const secureMessageDelivery = async (
  conversationId,
  event,
  message
) => {
  try {
    const conversation = await Conversation.findById(
      conversationId
    )
      .select("members")
      .lean();

    if (!conversation) return;

    const io = getIO();

    const rooms = conversation.members.map(
      (member) => `user:${member}`
    );

    if (!rooms.length) return;

    const sockets = await io.in(rooms).fetchSockets();

    for (const socket of sockets) {
      let session;

      try {
        session = await verifyToken(
          socket.data.token
        );

        if (
          String(session.user._id) !==
          String(socket.data.userId)
        ) {
          throw new Error("Invalid socket session");
        }

      } catch {
        socket.disconnect(true);
        continue;
      }

      const isMember = await Conversation.exists({
        _id: conversationId,
        members: session.user._id,
      });

      if (!isMember) continue;

      socket.emit(event, message);

      socket.emit("conversation:updated", {
        conversationId: String(conversationId),
      });
    }

  } catch (error) {
    console.error(
      "Secure delivery error:",
      error.name
    );
  }
};

module.exports = secureMessageDelivery;
