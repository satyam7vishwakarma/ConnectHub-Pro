
const { Server } = require("socket.io");
const mongoose = require("mongoose");

const User = require("../models/User");
const Conversation = require("../models/Conversation");

const {
  verifyToken,
} = require("../middleware/authMiddleware");

let io = null;

/* ==========================================
   SOCKET AUTHENTICATION
========================================== */

const authenticateSocket = async (token) => {
  if (
    typeof token !== "string" ||
    !token ||
    token.length > 4096
  ) {
    throw new Error("Authentication required");
  }

  return verifyToken(token);
};

/* ==========================================
   CONVERSATION MEMBERSHIP
========================================== */

const getConversation = async (
  conversationId,
  userId
) => {
  if (
    typeof conversationId !== "string" ||
    !mongoose.isValidObjectId(conversationId)
  ) {
    return null;
  }

  return Conversation.findOne({
    _id: conversationId,
    members: userId,
  })
    .select("members")
    .lean();
};

/* ==========================================
   ACTIVE MEMBER ROOMS
========================================== */

const getMemberRooms = async (
  members,
  excludeUserId
) => {
  const users = await User.find({
    _id: { $in: members },
    isActive: true,
  })
    .select("_id")
    .lean();

  return users
    .filter(
      (user) =>
        user._id.toString() !== excludeUserId
    )
    .map((user) => `user:${user._id}`);
};

/* ==========================================
   INITIALIZE SOCKET.IO
========================================== */

exports.initializeSocket = (
  server,
  allowedOrigins
) => {
  io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },

    allowRequest: (req, callback) => {
      const origin = req.headers.origin;

      callback(
        null,
        !origin ||
          allowedOrigins.includes(origin)
      );
    },

    maxHttpBufferSize: 100000,

    pingInterval: 25000,

    pingTimeout: 20000,
  });

  /* AUTHENTICATION MIDDLEWARE */

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token;

      const result =
        await authenticateSocket(token);

      socket.data.userId =
        result.user._id.toString();

      socket.data.username =
        result.user.username;

      socket.data.expiresAt =
        result.expiresAt;

      socket.data.token = token;

      next();

    } catch {
      next(new Error("Unauthorized"));
    }
  });

  /* ==========================================
     SOCKET CONNECTION
  ========================================== */

  io.on("connection", async (socket) => {
    const userId = socket.data.userId;

    const room = `user:${userId}`;

    let expiryTimer;

    let lastPresenceRequest = 0;
    let lastTypingRequest = 0;

    const typingConversations = new Map();

    const checkExpiry = () => {
      const remaining =
        socket.data.expiresAt - Date.now();

      if (remaining <= 0) {
        socket.disconnect(true);
        return;
      }

      expiryTimer = setTimeout(
        checkExpiry,
        Math.min(remaining, 2147483647)
      );
    };

    /* DISCONNECT CLEANUP */

    socket.on("disconnect", async () => {
      clearTimeout(expiryTimer);

      for (const timer of typingConversations.values()) {
        clearTimeout(timer);
      }

      typingConversations.clear();

      try {
        const remainingSockets =
          await io.in(room).fetchSockets();

        if (remainingSockets.length === 0) {
          await User.updateOne(
            {
              _id: userId,
              isActive: true,
            },
            {
              $set: {
                lastSeen: new Date(),
              },
            }
          );
        }

      } catch (error) {
        console.error(
          "Disconnect cleanup error:",
          error.name
        );
      }
    });

    /* SOCKET EVENT AUTHORIZATION */

    socket.use(async (packet, next) => {
      try {
        await authenticateSocket(
          socket.data.token
        );

        next();

      } catch {
        next(new Error("Unauthorized"));

        socket.disconnect(true);
      }
    });

    socket.on("error", (error) => {
      console.error(
        "Socket error:",
        error.message
      );
    });

    /* ==========================================
       GET CONVERSATION PRESENCE
    ========================================== */

    socket.on(
      "presence:get",
      async (payload, callback) => {
        if (typeof callback !== "function") {
          return;
        }

        try {
          const now = Date.now();

          if (now - lastPresenceRequest < 1500) {
            return callback({
              success: false,
              message: "Please slow down",
            });
          }

          lastPresenceRequest = now;

          const conversation =
            await getConversation(
              payload?.conversationId,
              userId
            );

          if (!conversation) {
            return callback({
              success: false,
              message: "Conversation not found",
            });
          }

          const members = await User.find({
            _id: {
              $in: conversation.members,
            },
            isActive: true,
          })
            .select("_id lastSeen")
            .lean();

          const presence = await Promise.all(
            members.map(async (member) => {
              const sockets = await io
                .in(`user:${member._id}`)
                .fetchSockets();

              return {
                userId: member._id.toString(),

                status:
                  sockets.length > 0
                    ? "online"
                    : "offline",

                lastSeen: member.lastSeen,
              };
            })
          );

          callback({
            success: true,
            conversationId:
              conversation._id.toString(),
            presence,
          });

        } catch {
          callback({
            success: false,
            message: "Failed to fetch presence",
          });
        }
      }
    );

    /* ==========================================
       TYPING INDICATOR
    ========================================== */

    const broadcastTyping = async (
      conversationId,
      isTyping
    ) => {
      const conversation =
        await getConversation(
          conversationId,
          userId
        );

      if (!conversation) return false;

      const rooms = await getMemberRooms(
        conversation.members,
        userId
      );

      if (rooms.length) {
        io.to(rooms).emit(
          "typing:update",
          {
            conversationId,
            userId,

            socketId: socket.id,

            username:
              socket.data.username,

            isTyping,
          }
        );
      }

      return true;
    };

    socket.on(
      "typing:set",
      async (payload) => {
        try {
          const now = Date.now();

          if (now - lastTypingRequest < 400) {
            return;
          }

          lastTypingRequest = now;

          const conversationId =
            payload?.conversationId;

          const isTyping =
            payload?.isTyping;

          if (
            typeof conversationId !== "string" ||
            typeof isTyping !== "boolean" ||
            !mongoose.isValidObjectId(
              conversationId
            )
          ) {
            return;
          }

          if (
            isTyping &&
            !typingConversations.has(
              conversationId
            ) &&
            typingConversations.size >= 10
          ) {
            return;
          }

          const existingTimer =
            typingConversations.get(
              conversationId
            );

          if (existingTimer) {
            clearTimeout(existingTimer);

            typingConversations.delete(
              conversationId
            );
          }

          const allowed =
            await broadcastTyping(
              conversationId,
              isTyping
            );

          if (
            allowed &&
            isTyping &&
            socket.connected
          ) {
            const timer = setTimeout(
              async () => {
                typingConversations.delete(
                  conversationId
                );

                try {
                  await broadcastTyping(
                    conversationId,
                    false
                  );

                } catch {
                  // Client also expires typing status.
                }
              },
              4000
            );

            typingConversations.set(
              conversationId,
              timer
            );
          }

        } catch (error) {
          console.error(
            "Typing error:",
            error.name
          );
        }
      }
    );

    /* ==========================================
       JOIN AUTHENTICATED USER ROOM
    ========================================== */

    try {
      await socket.join(room);

      await authenticateSocket(socket.data.token);

      checkExpiry();

      if (!socket.connected) return;

      socket.emit("connection:ready", {
        success: true,
        userId,
      });

      console.log(
        `Socket connected: ${socket.data.username}`
      );

    } catch {
      socket.disconnect(true);
    }
  });

  console.log(
    "Socket.IO Initialized Successfully"
  );

  console.log(
    "Presence and Typing System Enabled"
  );

  return io;
};

/* ==========================================
   GET SOCKET INSTANCE
========================================== */

exports.getIO = () => {
  if (!io) {
    throw new Error(
      "Socket.IO is not initialized"
    );
  }

  return io;
};

