
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  protect,
} = require("../middleware/authMiddleware");

const {
  createPrivateConversation,
  getConversations,
  getConversationById,
} = require("../controllers/conversationController");

const {
  getMessages,
  sendMessage,
} = require("../controllers/messageController");

const {
  markMessagesAsRead,
} = require("../controllers/readReceiptController");

const {
  createGroup,
} = require("../controllers/groupController");

const {
  manageGroup,
} = require("../controllers/groupManagementController");

const {
  uploadAttachment,
} = require("../middleware/uploadMiddleware");

const {
  checkAttachmentAccess,
  sendAttachment,
  downloadAttachment,
} = require("../controllers/attachmentController");

const {
  replyToMessage,
  editMessage,
  deleteMessage,
} = require("../controllers/messageActionController");

const {
  getUnreadCounts,
} = require("../controllers/notificationController");

const router = express.Router();

/* ==========================================
   RATE LIMITERS
========================================== */

const createLimiter = (
  windowMs,
  limit,
  message
) =>
  rateLimit({
    windowMs,
    limit,

    keyGenerator: (req) =>
      req.user._id.toString(),

    standardHeaders: "draft-7",

    legacyHeaders: false,

    message: {
      success: false,
      message,
    },
  });

const conversationLimiter = createLimiter(
  15 * 60 * 1000,
  50,
  "Too many conversation requests"
);

const groupLimiter = createLimiter(
  60 * 60 * 1000,
  20,
  "Too many group creation requests"
);

const groupManagementLimiter = createLimiter(
  60 * 1000,
  30,
  "Too many group management requests"
);

const messageLimiter = createLimiter(
  60 * 1000,
  120,
  "Too many messages. Please slow down."
);

const readReceiptLimiter = createLimiter(
  60 * 1000,
  120,
  "Too many read receipt requests"
);

const attachmentLimiter = createLimiter(
  60 * 60 * 1000,
  20,
  "Attachment upload limit reached"
);

const downloadLimiter = createLimiter(
  60 * 1000,
  60,
  "Too many download requests"
);

const messageActionLimiter = createLimiter(
  60 * 1000,
  60,
  "Too many message actions"
);

const notificationLimiter = createLimiter(
  60 * 1000,
  60,
  "Too many notification requests"
);

/* ==========================================
   AUTHENTICATION
========================================== */

router.use(protect);

/* ==========================================
   NOTIFICATIONS
========================================== */

router.get(
  "/unread-counts",
  notificationLimiter,
  getUnreadCounts
);

/* ==========================================
   PRIVATE CHAT
========================================== */

router.post(
  "/private",
  conversationLimiter,
  createPrivateConversation
);

/* ==========================================
   GROUP CHAT
========================================== */

router.post(
  "/group",
  groupLimiter,
  createGroup
);

router.get(
  "/",
  getConversations
);

router.patch(
  "/:id/group",
  groupManagementLimiter,
  manageGroup
);

/* ==========================================
   MESSAGES
========================================== */

router.get(
  "/:id/messages",
  getMessages
);

router.post(
  "/:id/messages",
  messageLimiter,
  sendMessage
);

/* ==========================================
   MESSAGE ACTIONS
========================================== */

router.post(
  "/:id/messages/:messageId/reply",
  messageLimiter,
  replyToMessage
);

router.patch(
  "/:id/messages/:messageId",
  messageActionLimiter,
  editMessage
);

router.delete(
  "/:id/messages/:messageId",
  messageActionLimiter,
  deleteMessage
);

/* ==========================================
   ATTACHMENTS
========================================== */

router.post(
  "/:id/attachments",
  attachmentLimiter,
  checkAttachmentAccess,
  uploadAttachment,
  sendAttachment
);

router.get(
  "/:id/attachments/:messageId",
  downloadLimiter,
  checkAttachmentAccess,
  downloadAttachment
);

/* ==========================================
   READ RECEIPTS
========================================== */

router.patch(
  "/:id/read",
  readReceiptLimiter,
  markMessagesAsRead
);

/* ==========================================
   SINGLE CONVERSATION
========================================== */

router.get(
  "/:id",
  getConversationById
);

module.exports = router;
