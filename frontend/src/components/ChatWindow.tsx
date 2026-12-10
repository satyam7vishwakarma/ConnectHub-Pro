import { lazy as lazyEmoji, Suspense as EmojiSuspense } from "react";
import { Theme, EmojiStyle } from "emoji-picker-react";

const FullEmojiPicker = lazyEmoji(
  () => import("emoji-picker-react")
);


import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
  ChangeEvent,
} from "react";

import {
  Send,
  Paperclip,
  Smile,
  LoaderCircle,
  Check,
  CheckCheck,
  MessageCircle,
  ArrowDown,
  X,
  ImageIcon,
  FileText,
  RefreshCw,
  WifiOff,
} from "lucide-react";

import toast from "react-hot-toast";

import Avatar from "./Avatar";
import AttachmentPreview from "./AttachmentPreview";
import MessageActions from "./MessageActions";
import messageActionService from "../services/messageActionService";

import chatService from "../services/chatService";

import attachmentService, {
  validateAttachment,
  formatFileSize,
  ALLOWED_FILE_TYPES,
} from "../services/attachmentService";

import socket from "../services/socket";

import {
  getErrorMessage,
} from "../services/api";

import useChatActivity from "../hooks/useChatActivity";

import type {
  ReadReceipt,
} from "../hooks/useChatActivity";

import type {
  Conversation,
  Message,
} from "../types/chat";

interface Props {
  conversation: Conversation;
  currentUserId: string;
  connected: boolean;
  onMessageSent: (message: Message) => void;
}



const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

const formatDate = (value: string) => {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(
    yesterday.getDate() - 1
  );

  if (
    date.toDateString() ===
    today.toDateString()
  ) {
    return "Today";
  }

  if (
    date.toDateString() ===
    yesterday.toDateString()
  ) {
    return "Yesterday";
  }

  return date.toLocaleDateString([], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

/* MERGE MESSAGES WITHOUT DUPLICATES */

const mergeMessages = (
  previous: Message[],
  incoming: Message[]
) => {
  const map = new Map<string, Message>();

  for (const message of [
    ...previous,
    ...incoming,
  ]) {
    const existing = map.get(message._id);

    if (!existing) {
      map.set(message._id, message);
      continue;
    }

    const receipts = new Map(
      existing.readBy.map((receipt) => [
        receipt.user,
        receipt,
      ])
    );

    for (const receipt of message.readBy) {
      receipts.set(receipt.user, receipt);
    }

    const latest =
      new Date(message.updatedAt).getTime() >=
      new Date(existing.updatedAt).getTime()
        ? message
        : existing;

    map.set(message._id, {
      ...latest,
      readBy: [...receipts.values()],
    });
  }

  return [...map.values()].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime() ||
      a._id.localeCompare(b._id)
  );
};

export default function ChatWindow({
  conversation,
  currentUserId,
  connected,
  onMessageSent,
}: Props) {
  const [messages, setMessages] =
    useState<Message[]>([]);

  const [replyMessage, setReplyMessage] =
    useState<Message | null>(null);

  const [editingMessage, setEditingMessage] =
    useState<Message | null>(null);

  const deletingRef = useRef(false);

  const [content, setContent] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [sending, setSending] =
    useState(false);

  const [error, setError] =
    useState("");

  const [hasMore, setHasMore] =
    useState(false);

  const [nextCursor, setNextCursor] =
    useState<string | undefined>();

  const [showEmojis, setShowEmojis] =
    useState(false);

  const [selectedFile, setSelectedFile] =
    useState<File | null>(null);

  const [localPreview, setLocalPreview] =
    useState("");

  const [uploadProgress, setUploadProgress] =
    useState(0);

  const [nearBottom, setNearBottom] =
    useState(true);

  const [visible, setVisible] =
    useState(
      document.visibilityState === "visible" &&
      document.hasFocus()
    );

  const scrollRef =
    useRef<HTMLDivElement>(null);

  const bottomRef =
    useRef<HTMLDivElement>(null);

  const inputRef =
    useRef<HTMLTextAreaElement>(null);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const sendingRef = useRef(false);
  const activeRef = useRef(true);
  const nearBottomRef = useRef(true);

  const readThroughRef = useRef("");

  const requestVersion = useRef(0);

  const uploadController =
    useRef<AbortController | null>(null);

  const pendingMessageId =
    useRef<string | null>(null);

  const {
    presence,
    typingUsers,
    notifyTyping,
    stopTyping,
    markAsRead,
  } = useChatActivity(
    conversation._id,
    currentUserId,
    connected
  );

  const otherUser =
    conversation.members.find(
      (member) =>
        member._id !== currentUserId
    );

  const otherPresence = presence.find(
    (member) =>
      member.userId === otherUser?._id
  );

  const recipients =
    conversation.members.filter(
      (member) =>
        member._id !== currentUserId
    );

  /* COMPONENT LIFECYCLE */

  useEffect(() => {
    activeRef.current = true;

    return () => {
      activeRef.current = false;
      requestVersion.current++;

      uploadController.current?.abort();
    };
  }, []);

  /* PAGE VISIBILITY */

  useEffect(() => {
    const updateVisibility = () => {
      setVisible(
        document.visibilityState === "visible" &&
        document.hasFocus()
      );
    };

    document.addEventListener(
      "visibilitychange",
      updateVisibility
    );

    window.addEventListener(
      "focus",
      updateVisibility
    );

    window.addEventListener(
      "blur",
      updateVisibility
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        updateVisibility
      );

      window.removeEventListener(
        "focus",
        updateVisibility
      );

      window.removeEventListener(
        "blur",
        updateVisibility
      );
    };
  }, []);

  /* SCROLL TO BOTTOM */

  const scrollToBottom = useCallback(
    (smooth = false) => {
      bottomRef.current?.scrollIntoView({
        behavior: smooth ? "smooth" : "auto",
        block: "end",
      });
    },
    []
  );

  const handleScroll = () => {
    const element = scrollRef.current;

    if (!element) return;

    const distance =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    const bottom = distance < 100;

    nearBottomRef.current = bottom;
    setNearBottom(bottom);
  };

  /* LOAD MESSAGE HISTORY */

  const loadMessages = useCallback(
    async (silent = false) => {
      const version =
        ++requestVersion.current;

      if (!silent) {
        setLoading(true);
        setError("");
      }

      try {
        const result =
          await chatService.getMessages(
            conversation._id
          );

        if (
          !activeRef.current ||
          version !== requestVersion.current
        ) {
          return;
        }

        setMessages((previous) =>
          mergeMessages(
            previous,
            result.messages
          )
        );

        setHasMore(
          result.pagination.hasMore
        );

        setNextCursor(
          result.pagination.nextCursor ||
            undefined
        );

        setError("");

        if (
          !silent ||
          nearBottomRef.current
        ) {
          requestAnimationFrame(() =>
            scrollToBottom()
          );
        }

      } catch (err) {
        if (
          activeRef.current &&
          version === requestVersion.current &&
          !silent
        ) {
          setError(getErrorMessage(err));
        }

      } finally {
        if (
          activeRef.current &&
          version === requestVersion.current
        ) {
          setLoading(false);
        }
      }
    },
    [
      conversation._id,
      scrollToBottom,
    ]
  );

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  /* REFRESH AFTER RECONNECT */

  useEffect(() => {
    if (connected) {
      void loadMessages(true);
    }
  }, [connected, loadMessages]);

  /* LOAD OLDER MESSAGES */

  const loadOlderMessages = async () => {
    if (
      loadingMore ||
      !hasMore ||
      !nextCursor
    ) {
      return;
    }

    const element = scrollRef.current;

    const previousHeight =
      element?.scrollHeight || 0;

    const previousTop =
      element?.scrollTop || 0;

    setLoadingMore(true);

    try {
      const result =
        await chatService.getMessages(
          conversation._id,
          nextCursor
        );

      if (!activeRef.current) return;

      setMessages((previous) =>
        mergeMessages(
          previous,
          result.messages
        )
      );

      setHasMore(
        result.pagination.hasMore
      );

      setNextCursor(
        result.pagination.nextCursor ||
          undefined
      );

      requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop =
            previousTop +
            scrollRef.current.scrollHeight -
            previousHeight;
        }
      });

    } catch (err) {
      toast.error(getErrorMessage(err));

    } finally {
      if (activeRef.current) {
        setLoadingMore(false);
      }
    }
  };

  /* READ RECEIPTS */

  const applyReadReceipt = useCallback(
    (receipt: ReadReceipt) => {
      if (
        receipt.conversationId !==
        conversation._id
      ) {
        return;
      }

      const throughTime = new Date(
        receipt.throughCreatedAt
      ).getTime();

      setMessages((previous) =>
        previous.map((message) => {
          const messageTime = new Date(
            message.createdAt
          ).getTime();

          const covered =
            messageTime < throughTime ||
            (
              messageTime === throughTime &&
              message._id <= receipt.messageId
            );

          if (
            !covered ||
            message.readBy.some(
              (entry) =>
                entry.user === receipt.userId
            )
          ) {
            return message;
          }

          return {
            ...message,
            readBy: [
              ...message.readBy,
              {
                user: receipt.userId,
                readAt: receipt.readAt,
              },
            ],
          };
        })
      );
    },
    [conversation._id]
  );

  /* REAL-TIME MESSAGE EVENTS */

  useEffect(() => {
    const handleMessage = (
      message: Message
    ) => {
      if (
        message.conversation !==
        conversation._id
      ) {
        return;
      }

      setMessages((previous) =>
        mergeMessages(
          previous,
          [message]
        )
      );

      if (
        nearBottomRef.current ||
        message.sender === currentUserId
      ) {
        requestAnimationFrame(() =>
          scrollToBottom(true)
        );
      }
    };

    const handleUpdatedMessage = (message: Message) => {
      if (message.conversation !== conversation._id) {
        return;
      }

      setMessages((previous) =>
        mergeMessages(previous, [message])
      );

      if (message.isDeleted) {
        setReplyMessage((previous) =>
          previous?._id === message._id
            ? null
            : previous
        );
      }
    };

    socket.on(
      "message:updated",
      handleUpdatedMessage
    );

    socket.on(
      "message:new",
      handleMessage
    );

    socket.on(
      "message:read",
      applyReadReceipt
    );

    return () => {
      socket.off(
        "message:updated",
        handleUpdatedMessage
      );

      socket.off(
        "message:new",
        handleMessage
      );

      socket.off(
        "message:read",
        applyReadReceipt
      );
    };
  }, [
    conversation._id,
    currentUserId,
    scrollToBottom,
    applyReadReceipt,
  ]);

  /* MARK VISIBLE MESSAGES AS READ */

  useEffect(() => {
    if (
      !visible ||
      !nearBottom ||
      loading ||
      messages.length === 0
    ) {
      return;
    }

    const unread = [...messages]
      .reverse()
      .find(
        (message) =>
          message.sender !== currentUserId &&
          !message.readBy.some(
            (receipt) =>
              receipt.user === currentUserId
          )
      );

    if (
      !unread ||
      readThroughRef.current === unread._id
    ) {
      return;
    }

    const timer = window.setTimeout(
      async () => {
        readThroughRef.current =
          unread._id;

        try {
          const receipt =
            await markAsRead(unread._id);

          if (
            receipt &&
            activeRef.current
          ) {
            applyReadReceipt(receipt);
          }

        } catch {
          readThroughRef.current = "";
        }
      },
      350
    );

    return () =>
      window.clearTimeout(timer);
  }, [
    messages,
    currentUserId,
    visible,
    nearBottom,
    loading,
    markAsRead,
    applyReadReceipt,
  ]);

  /* LOCAL IMAGE PREVIEW */

  useEffect(() => {
    if (
      !selectedFile ||
      !selectedFile.type.startsWith("image/")
    ) {
      setLocalPreview("");
      return;
    }

    const url =
      URL.createObjectURL(selectedFile);

    setLocalPreview(url);

    return () =>
      URL.revokeObjectURL(url);
  }, [selectedFile]);

  /* SELECT FILE */

  const selectFile = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || sendingRef.current) {
      return;
    }

    const validation =
      validateAttachment(file);

    if (validation) {
      toast.error(validation);
      return;
    }

    pendingMessageId.current = null;

    setSelectedFile(file);
    setUploadProgress(0);
    setShowEmojis(false);

    inputRef.current?.focus();
  };

  const removeFile = () => {
    if (sendingRef.current) return;

    setSelectedFile(null);
    setUploadProgress(0);

    pendingMessageId.current = null;
  };

  /* MESSAGE ACTIONS */

  const startReply = (message: Message) => {
    if (sendingRef.current || message.isDeleted) return;

    setEditingMessage(null);
    setReplyMessage(message);
    setSelectedFile(null);
    setUploadProgress(0);
    setShowEmojis(false);

    pendingMessageId.current = null;

    inputRef.current?.focus();
  };

  const startEdit = (message: Message) => {
    if (
      sendingRef.current ||
      message.isDeleted ||
      message.sender !== currentUserId ||
      message.type !== "text"
    ) return;

    setReplyMessage(null);
    setEditingMessage(message);
    setSelectedFile(null);
    setUploadProgress(0);
    setShowEmojis(false);
    setContent(message.content);

    pendingMessageId.current = null;

    inputRef.current?.focus();
  };

  const cancelMessageAction = () => {
    if (sendingRef.current) return;

    if (editingMessage) {
      setContent("");
    }

    setReplyMessage(null);
    setEditingMessage(null);

    pendingMessageId.current = null;

    inputRef.current?.focus();
  };

  const deleteMessage = async (message: Message) => {
    if (
      deletingRef.current ||
      sendingRef.current ||
      message.sender !== currentUserId ||
      message.isDeleted
    ) return;

    if (!window.confirm(
      "Delete this message for everyone?"
    )) return;

    deletingRef.current = true;

    try {
      const result = await messageActionService.remove(
        conversation._id,
        message._id
      );

      if (!activeRef.current) return;

      setMessages((previous) =>
        mergeMessages(previous, [result.message])
      );

      if (
        editingMessage?._id === message._id ||
        replyMessage?._id === message._id
      ) {
        cancelMessageAction();
      }

      toast.success("Message deleted");

    } catch (error) {
      toast.error(getErrorMessage(error));

    } finally {
      deletingRef.current = false;
    }
  };

  /* SEND TEXT OR ATTACHMENT */

  const sendMessage = async (
    event?: FormEvent
  ) => {
    event?.preventDefault();

    const text = content.trim();

    if (
      sendingRef.current ||
      (!text && !selectedFile)
    ) {
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setShowEmojis(false);

    stopTyping();

    const clientMessageId =
      pendingMessageId.current ||
      crypto.randomUUID();

    pendingMessageId.current =
      clientMessageId;

    try {
      let result;

      if (editingMessage) {
        result = await messageActionService.edit(
          conversation._id,
          editingMessage._id,
          text
        );

      } else if (replyMessage) {
        result = await messageActionService.reply(
          conversation._id,
          replyMessage._id,
          text,
          clientMessageId
        );

      } else if (selectedFile) {
        setUploadProgress(0);

        const controller =
          new AbortController();

        uploadController.current =
          controller;

        result =
          await attachmentService.upload(
            conversation._id,
            selectedFile,
            text,
            clientMessageId,
            (progress) => {
              if (activeRef.current) {
                setUploadProgress(progress);
              }
            },
            controller.signal
          );

      } else {
        result =
          await chatService.sendMessage(
            conversation._id,
            {
              content: text,
              clientMessageId,
            }
          );
      }

      if (!activeRef.current) return;

      setMessages((previous) =>
        mergeMessages(
          previous,
          [result.message]
        )
      );

      if (!editingMessage) {
        onMessageSent(result.message);
      }

      setReplyMessage(null);
      setEditingMessage(null);

      setContent("");
      setSelectedFile(null);
      setUploadProgress(0);

      pendingMessageId.current = null;

      requestAnimationFrame(() =>
        scrollToBottom(true)
      );

    } catch (err) {
      if (activeRef.current) {
        toast.error(getErrorMessage(err));
      }

    } finally {
      uploadController.current = null;
      sendingRef.current = false;

      if (activeRef.current) {
        setSending(false);
        inputRef.current?.focus();
      }
    }
  };

  const updateContent = (
    value: string
  ) => {
    pendingMessageId.current = null;

    setContent(value);
    notifyTyping(value);
  };

  const typingText =
    typingUsers.length === 1
      ? `${typingUsers[0].username} is typing...`
      : typingUsers.length > 1
        ? `${typingUsers.length} people are typing...`
        : "";

  return (
    <div className="flex-1 min-h-0 flex flex-col relative">

      {/* PRESENCE STATUS */}

      <div className="shrink-0 px-5 py-2 bg-[#101420] border-b border-white/5 flex items-center gap-2 text-[11px]">

        {!connected ? (
          <>
            <WifiOff
              size={13}
              className="text-amber-400"
            />

            <span className="text-amber-400">
              Reconnecting to live chat...
            </span>
          </>
        ) : conversation.type === "private" ? (
          <>
            <span className={`w-2 h-2 rounded-full ${
              otherPresence?.status === "online"
                ? "bg-emerald-400"
                : "bg-slate-600"
            }`} />

            <span className="text-slate-400">
              {otherPresence?.status === "online"
                ? "Online now"
                : otherPresence?.lastSeen
                  ? `Last seen ${formatDate(
                      otherPresence.lastSeen
                    )} at ${formatTime(
                      otherPresence.lastSeen
                    )}`
                  : "Offline"}
            </span>
          </>
        ) : (
          <span className="text-slate-400">
            {presence.filter(
              (member) =>
                member.status === "online"
            ).length} online
          </span>
        )}

      </div>

      {/* MESSAGE HISTORY */}

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden auth-grid px-3 sm:px-6 py-5"
      >

        {loading ? (
          <div className="h-full flex items-center justify-center">

            <LoaderCircle
              size={30}
              className="animate-spin text-violet-400"
            />

          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center gap-4">

            <p className="text-red-400 text-sm">
              {error}
            </p>

            <button
              onClick={() => loadMessages()}
              className="flex items-center gap-2 text-violet-400 text-sm"
            >
              <RefreshCw size={16} />
              Try again
            </button>

          </div>
        ) : (
          <>

            {hasMore && (
              <div className="flex justify-center mb-5">

                <button
                  disabled={loadingMore}
                  onClick={loadOlderMessages}
                  className="flex items-center gap-2 text-xs bg-white/5 border border-white/10 rounded-full px-4 py-2 text-slate-400"
                >

                  {loadingMore && (
                    <LoaderCircle
                      size={14}
                      className="animate-spin"
                    />
                  )}

                  Load older messages

                </button>

              </div>
            )}

            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center p-5">

                <div className="w-20 h-20 bg-violet-500/10 border border-violet-500/20 rounded-3xl flex items-center justify-center mb-5">

                  <MessageCircle
                    size={36}
                    className="text-violet-400"
                  />

                </div>

                <h3 className="font-semibold text-lg">
                  Start the conversation
                </h3>

                <p className="text-sm text-slate-500 mt-2">
                  Send a message, photo or document.
                </p>

              </div>
            )}

            {messages.map((message, index) => {
              const own =
                message.sender === currentUserId;

              const sender =
                conversation.members.find(
                  (member) =>
                    member._id === message.sender
                );

              const replyId = (
                message as Message & {
                  replyTo?: string | null;
                }
              ).replyTo;

              const originalMessage = replyId
                ? messages.find(
                    (item) => item._id === replyId
                  )
                : undefined;

              const originalSender =
                conversation.members.find(
                  (member) =>
                    member._id === originalMessage?.sender
                );

              const previous =
                messages[index - 1];

              const showDate =
                !previous ||
                new Date(
                  previous.createdAt
                ).toDateString() !==
                new Date(
                  message.createdAt
                ).toDateString();

              const allRead =
                recipients.length > 0 &&
                recipients.every(
                  (member) =>
                    message.readBy.some(
                      (receipt) =>
                        receipt.user === member._id
                    )
                );

              return (
                <div key={message._id}>

                  {showDate && (
                    <div className="flex justify-center my-6">

                      <span className="text-[11px] text-slate-500 bg-[#141827] border border-white/5 rounded-full px-4 py-1.5">
                        {formatDate(
                          message.createdAt
                        )}
                      </span>

                    </div>
                  )}

                  <div className={`flex items-end gap-2 mb-3 ${
                    own
                      ? "justify-end"
                      : "justify-start"
                  }`}>

                    {!own && (
                      <Avatar
                        name={
                          sender?.name ||
                          "Former member"
                        }
                        avatar={sender?.avatar}
                        size="sm"
                      />
                    )}

                    <div className={`max-w-[82%] sm:max-w-[72%] min-w-0 px-3.5 py-2.5 rounded-2xl ${
                      own
                        ? "bg-gradient-to-br from-violet-600 to-indigo-600 rounded-br-md text-white"
                        : "bg-[#1b2030] border border-white/5 rounded-bl-md text-slate-200"
                    }`}>

                      {!own &&
                        conversation.type === "group" && (
                          <p className="text-xs font-semibold text-violet-300 mb-1.5">
                            {sender?.name ||
                              "Former member"}
                          </p>
                        )}

                      <MessageActions
                        message={message}
                        own={own}
                        onReply={startReply}
                        onEdit={startEdit}
                        onDelete={deleteMessage}
                      />

                      {message.isDeleted ? (
                        <p className="text-sm italic opacity-60">
                          This message was deleted
                        </p>
                      ) : (
                        <>

                          {replyId && (
                            <div className="mb-2 p-2.5 rounded-lg bg-black/20 border-l-2 border-violet-300">

                              <p className="text-[11px] font-semibold text-violet-200">
                                {originalSender?.name || "Original message"}
                              </p>

                              <p className="text-xs opacity-70 truncate mt-1">
                                {!originalMessage
                                  ? "Earlier message"
                                  : originalMessage.isDeleted
                                    ? "Message deleted"
                                    : originalMessage.content ||
                                      originalMessage.attachment?.fileName ||
                                      "Attachment"}
                              </p>

                            </div>
                          )}

                          {message.type !== "text" && (
                            <AttachmentPreview
                              message={message}
                              own={own}
                            />
                          )}

                          {message.content && (
                            <p className={`text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed ${
                              message.type !== "text"
                                ? "mt-2"
                                : ""
                            }`}>
                              {message.content}
                            </p>
                          )}

                        </>
                      )}

                      <div className="flex items-center justify-end gap-1.5 mt-1.5">

                        {message.isEdited &&
                          !message.isDeleted && (
                            <span className="text-[10px] opacity-50">
                              edited
                            </span>
                          )}

                        <span className="text-[10px] opacity-60">
                          {formatTime(
                            message.createdAt
                          )}
                        </span>

                        {own && (
                          allRead ? (
                            <CheckCheck
                              size={15}
                              className="text-cyan-300"
                              aria-label="Read"
                            />
                          ) : (
                            <Check
                              size={15}
                              className="text-white/60"
                              aria-label="Sent"
                            />
                          )
                        )}

                      </div>

                    </div>

                  </div>

                </div>
              );
            })}

          </>
        )}

        <div ref={bottomRef} />

      </div>

      {/* SCROLL DOWN BUTTON */}

      {!nearBottom && (
        <button
          onClick={() => scrollToBottom(true)}
          aria-label="Scroll to latest messages"
          className="absolute bottom-28 right-5 z-10 p-3 rounded-full bg-[#24283b] border border-white/10 text-violet-300 shadow-lg"
        >
          <ArrowDown size={20} />
        </button>
      )}

      {/* TYPING INDICATOR */}

      {typingText && (
        <div className="px-5 py-2 flex items-center gap-2 text-xs text-violet-400">

          <div className="flex gap-1">

            {[0, 1, 2].map((index) => (
              <span
                key={index}
                style={{
                  animationDelay:
                    `${index * 120}ms`,
                }}
                className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce"
              />
            ))}

          </div>

          {typingText}

        </div>
      )}

      {/* COMPOSER */}

      <div className="shrink-0 relative p-3 sm:p-5 bg-[#101420] border-t border-white/5">

        {(replyMessage || editingMessage) && (
          <div className="mb-3 flex items-center gap-3 rounded-xl border-l-4 border-violet-500 bg-[#1b2030] p-3">

            <div className="flex-1 min-w-0">

              <p className="text-xs font-semibold text-violet-400">
                {editingMessage
                  ? "Editing message"
                  : "Replying to message"}
              </p>

              <p className="text-xs text-slate-400 truncate mt-1">
                {(editingMessage || replyMessage)?.content ||
                  (editingMessage || replyMessage)?.attachment?.fileName ||
                  "Attachment"}
              </p>

            </div>

            <button
              type="button"
              disabled={sending}
              onClick={cancelMessageAction}
              aria-label="Cancel message action"
              className="p-2 text-slate-400 hover:text-white"
            >
              <X size={18} />
            </button>

          </div>
        )}

        {/* SELECTED FILE PREVIEW */}

        {selectedFile && (
          <div className="mb-3 bg-[#1b2030] border border-white/10 rounded-2xl p-3">

            <div className="flex items-center gap-3">

              {localPreview ? (
                <img
                  src={localPreview}
                  alt="Selected image"
                  className="w-16 h-16 rounded-xl object-cover"
                />
              ) : (
                <div className="w-14 h-14 shrink-0 rounded-xl bg-violet-500/15 flex items-center justify-center">

                  <FileText
                    size={27}
                    className="text-violet-400"
                  />

                </div>
              )}

              <div className="flex-1 min-w-0">

                <p className="text-sm font-medium truncate">
                  {selectedFile.name}
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {formatFileSize(
                    selectedFile.size
                  )}
                </p>

                {sending && (
                  <p className="text-xs text-violet-400 mt-2">
                    {uploadProgress >= 99
                      ? "Processing attachment..."
                      : `Uploading ${uploadProgress}%`}
                  </p>
                )}

              </div>

              <button
                disabled={sending}
                onClick={removeFile}
                aria-label="Remove selected file"
                className="p-2 text-slate-400 hover:text-white disabled:opacity-30"
              >
                <X size={20} />
              </button>

            </div>

            {sending && (
              <div className="h-1.5 mt-4 bg-white/5 rounded-full overflow-hidden">

                <div
                  style={{
                    width: `${uploadProgress}%`,
                  }}
                  className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 rounded-full transition-all duration-300"
                />

              </div>
            )}

          </div>
        )}

        {/* EMOJI PICKER */}

{showEmojis && (
  <div
    className="absolute bottom-full right-2 mb-3 z-50 w-[min(350px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-white/10 bg-[#181c2b] shadow-2xl"
  >
    <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
      <div>
        <h3 className="text-sm font-semibold text-white">
          Emoji Library
        </h3>
        <p className="text-[11px] text-slate-400">
          Express yourself
        </p>
      </div>

      <button
        type="button"
        aria-label="Close emojis"
        onClick={() => setShowEmojis(false)}
        className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
      >
        <X size={18} />
      </button>
    </div>

    <EmojiSuspense
      fallback={
        <div className="h-64 flex items-center justify-center text-sm text-violet-400">
          Loading emojis...
        </div>
      }
    >
      <FullEmojiPicker
        theme={Theme.DARK}
        emojiStyle={EmojiStyle.NATIVE}
        width="100%"
        height="min(400px, 45dvh)"
        searchDisabled={false}
        skinTonesDisabled={false}
        lazyLoadEmojis={true}
        previewConfig={{
          showPreview: false
        }}
        searchPlaceholder="Search emojis..."
        onEmojiClick={(emojiData) => {
          if (sendingRef.current) return;

          const nextContent = content + emojiData.emoji;

          if (nextContent.length <= 5000) {
            updateContent(nextContent);
          }

          inputRef.current?.focus();
        }}
      />
    </EmojiSuspense>
  </div>
)}

        <form
          onSubmit={sendMessage}
          className="flex items-end gap-2 bg-[#1b2030] border border-white/5 rounded-2xl p-2"
        >

          <input
            ref={fileInputRef}
            type="file"
            accept={ALLOWED_FILE_TYPES.join(",")}
            onChange={selectFile}
            className="hidden"
          />

          <button
            type="button"
            disabled={
              sending ||
              !!replyMessage ||
              !!editingMessage
            }
            onClick={() =>
              fileInputRef.current?.click()
            }
            title="Attach image or document"
            aria-label="Attach file"
            className="p-3 text-slate-400 hover:text-violet-400 hover:bg-white/5 rounded-xl disabled:opacity-40"
          >

            {selectedFile?.type.startsWith(
              "image/"
            ) ? (
              <ImageIcon size={21} />
            ) : (
              <Paperclip size={21} />
            )}

          </button>

          <textarea
            ref={inputRef}
            rows={1}
            maxLength={5000}
            disabled={sending}
            value={content}
            placeholder={
              editingMessage
                ? "Edit your message..."
                : replyMessage
                  ? "Write a reply..."
                  : selectedFile
                    ? "Add a caption..."
                    : "Type a message..."
            }
            onChange={(event) =>
              updateContent(
                event.target.value
              )
            }
            onBlur={stopTyping}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();

                void sendMessage();
              }
            }}
            className="flex-1 min-w-0 bg-transparent resize-none outline-none text-sm py-3 max-h-28 text-slate-100 placeholder:text-slate-600"
          />

          <button
            type="button"
            disabled={sending}
            aria-label="Choose emoji"
            onClick={() =>
              setShowEmojis(!showEmojis)
            }
            className="p-3 text-slate-400 hover:text-violet-400 rounded-xl"
          >
            <Smile size={21} />
          </button>

          <button
            type="submit"
            disabled={
              sending ||
              (
                !content.trim() &&
                !selectedFile
              )
            }
            aria-label="Send message"
            className="w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/15 disabled:opacity-40 disabled:cursor-not-allowed"
          >

            {sending ? (
              <LoaderCircle
                size={20}
                className="animate-spin"
              />
            ) : (
              <Send size={20} />
            )}

          </button>

        </form>

        <p className="text-center text-[10px] text-slate-600 mt-2">
          Enter to send Â· Shift + Enter for new line Â· Max file size 10 MB
        </p>

      </div>

    </div>
  );
}


