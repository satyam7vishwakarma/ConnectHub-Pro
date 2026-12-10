import {
  Bell as NotificationBell,
  BellOff as NotificationBellOff,
  Volume2 as NotificationVolume,
  VolumeX as NotificationVolumeOff,
} from "lucide-react";

import useNotifications from "../hooks/useNotifications";
import UnreadBadge from "../components/UnreadBadge";
import ProfileSettings from "../components/ProfileSettings";


import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  MessageCircle,
  MessageSquare,
  Search,
  Plus,
  Users,
  LogOut,
  Settings,
  ArrowLeft,
  PanelRight,
  X,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  Wifi,
  WifiOff,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

import Avatar from "../components/Avatar";
import NewChatModal from "../components/NewChatModal";
import ChatWindow from "../components/ChatWindow";
import GroupDetails from "../components/GroupDetails";

import chatService from "../services/chatService";

import socket, {
  connectSocket,
  disconnectSocket,
} from "../services/socket";

import { getErrorMessage } from "../services/api";

import type {
  Conversation,
  Message,
} from "../types/chat";

const sortConversations = (
  conversations: Conversation[]
) =>
  [...conversations].sort(
    (a, b) =>
      new Date(b.lastMessageAt).getTime() -
      new Date(a.lastMessageAt).getTime() ||
      b._id.localeCompare(a._id)
  );

const formatTime = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  if (
    date.toDateString() ===
    new Date().toDateString()
  ) {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString([], {
    day: "numeric",
    month: "short",
  });
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [conversations, setConversations] =
    useState<Conversation[]>([]);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  const [connected, setConnected] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showMyProfile, setShowMyProfile] = useState(false);
  const [mobileChat, setMobileChat] = useState(false);

  const removedIds = useRef(new Set<string>());
  const requestVersion = useRef(0);

  const selected = conversations.find(
    (item) => item._id === selectedId
  );

  const getOtherUser = (conversation: Conversation) =>
    conversation.members.find(
      (member) => member._id !== user?._id
    );

  const getName = (conversation: Conversation) =>
    conversation.type === "group"
      ? conversation.name || "Group Chat"
      : getOtherUser(conversation)?.name || "Unknown User";

  const getAvatar = (conversation: Conversation) =>
    conversation.type === "group"
      ? conversation.avatar
      : getOtherUser(conversation)?.avatar;

  const getPreview = (conversation: Conversation) => {
    const message = conversation.lastMessage;

    if (!message) return "Start a conversation";
    if (message.isDeleted) return "Message deleted";
    if (message.type === "image") return "Image";
    if (message.type === "file") return "Attachment";

    return (
      (message.sender === user?._id ? "You: " : "") +
      message.content
    );
  };

  /* CONVERSATION STATE */

  const upsertConversation = useCallback(
    (conversation: Conversation) => {
      if (removedIds.current.has(conversation._id)) {
        return;
      }

      setConversations((previous) => {
        const existing = previous.find(
          (item) => item._id === conversation._id
        );

        const incomingTime = new Date(
          conversation.lastMessageAt
        ).getTime();

        const existingTime = existing
          ? new Date(existing.lastMessageAt).getTime()
          : 0;

        const preservePreview =
          existing &&
          (
            existingTime > incomingTime ||
            (
              existingTime === incomingTime &&
              (existing.lastMessage?._id || "") >
              (conversation.lastMessage?._id || "")
            )
          );

        const updated = preservePreview
          ? {
              ...conversation,
              lastMessage: existing.lastMessage,
              lastMessageAt: existing.lastMessageAt,
            }
          : conversation;

        return sortConversations([
          updated,
          ...previous.filter(
            (item) => item._id !== updated._id
          ),
        ]);
      });
    },
    []
  );

  const removeConversation = useCallback(
    (id: string) => {
      removedIds.current.add(id);

      setConversations((previous) =>
        previous.filter((item) => item._id !== id)
      );

      setSelectedId((previous) =>
        previous === id ? null : previous
      );
    },
    []
  );

  useEffect(() => {
    if (!selectedId) {
      setShowProfile(false);
      setMobileChat(false);
    }
  }, [selectedId]);

  /* LOAD CONVERSATIONS */

  const loadConversations = useCallback(
    async (silent = false) => {
      const version = ++requestVersion.current;

      if (!silent) {
        setLoading(true);
        setError("");
      }

      try {
        const result =
          await chatService.getConversations(1, 30);

        if (version !== requestVersion.current) return;

        result.conversations.forEach(
          upsertConversation
        );

        setPage(1);
        setTotalPages(result.pagination.totalPages);
        setError("");

      } catch (err) {
        if (
          version === requestVersion.current &&
          !silent
        ) {
          setError(getErrorMessage(err));
        }

      } finally {
        if (version === requestVersion.current) {
          setLoading(false);
        }
      }
    },
    [upsertConversation]
  );

  /* MESSAGE PREVIEW */

  const updateMessagePreview = useCallback(
    (message: Message) => {
      if (removedIds.current.has(message.conversation)) {
        return;
      }

      setConversations((previous) =>
        sortConversations(
          previous.map((conversation) => {
            if (
              conversation._id !== message.conversation
            ) {
              return conversation;
            }

            const incomingTime = new Date(
              message.createdAt
            ).getTime();

            const existingTime = new Date(
              conversation.lastMessageAt
            ).getTime();

            if (
              conversation.lastMessage &&
              (
                existingTime > incomingTime ||
                (
                  existingTime === incomingTime &&
                  conversation.lastMessage._id > message._id
                )
              )
            ) {
              return conversation;
            }

            return {
              ...conversation,
              lastMessageAt: message.createdAt,
              lastMessage: {
                _id: message._id,
                content: message.content,
                sender: message.sender,
                type: message.type,
                createdAt: message.createdAt,
                isDeleted: message.isDeleted,
              },
            };
          })
        )
      );
    },
    []
  );

  /* SOCKET.IO */

  useEffect(() => {
    let active = true;

    const eventVersions = new Map<string, number>();

    const handleReady = () => {
      setConnected(true);
      void loadConversations(true);
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleUpdated = async ({
      conversationId,
    }: {
      conversationId: string;
    }) => {
      const version =
        (eventVersions.get(conversationId) || 0) + 1;

      eventVersions.set(conversationId, version);

      try {
        const result =
          await chatService.getConversationById(
            conversationId
          );

        if (
          active &&
          eventVersions.get(conversationId) === version
        ) {
          removedIds.current.delete(conversationId);

          upsertConversation(result.conversation);
        }

      } catch {
        // Manual refresh remains available.
      }
    };

    const handleRemoved = ({
      conversationId,
    }: {
      conversationId: string;
    }) => {
      eventVersions.set(
        conversationId,
        (eventVersions.get(conversationId) || 0) + 1
      );

      removeConversation(conversationId);
    };

    socket.on("connection:ready", handleReady);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleDisconnect);

    socket.on("message:new", updateMessagePreview);
    socket.on("conversation:updated", handleUpdated);
    socket.on("conversation:removed", handleRemoved);

    connectSocket();
    void loadConversations();

    return () => {
      active = false;

      requestVersion.current++;

      socket.off("connection:ready", handleReady);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleDisconnect);

      socket.off("message:new", updateMessagePreview);
      socket.off("conversation:updated", handleUpdated);
      socket.off("conversation:removed", handleRemoved);

      disconnectSocket();
    };
  }, [
    loadConversations,
    upsertConversation,
    updateMessagePreview,
    removeConversation,
  ]);

  /* PAGINATION */

  const loadMore = async () => {
    if (loadingMore || page >= totalPages) return;

    setLoadingMore(true);

    try {
      const result =
        await chatService.getConversations(page + 1, 30);

      result.conversations.forEach(upsertConversation);

      setPage(result.pagination.page);
      setTotalPages(result.pagination.totalPages);

    } catch (err) {
      toast.error(getErrorMessage(err));

    } finally {
      setLoadingMore(false);
    }
  };

  const filtered = conversations.filter((conversation) => {
    const query = search.trim().toLowerCase();

    return (
      getName(conversation).toLowerCase().includes(query) ||
      (getOtherUser(conversation)?.username || "")
        .toLowerCase()
        .includes(query)
    );
  });

  const openConversation = (
    conversation: Conversation
  ) => {
    setSelectedId(conversation._id);
    setMobileChat(true);
    setShowProfile(false);
  };

  const handleCreated = (
    conversation: Conversation
  ) => {
    removedIds.current.delete(conversation._id);

    upsertConversation(conversation);

    setSearch("");
    setShowNewChat(false);

    openConversation(conversation);
  };

  const handleLogout = () => {
    disconnectSocket();
    logout();

    toast.success("Logged out successfully");

    navigate("/login", { replace: true });
  };

  const otherUser = selected
    ? getOtherUser(selected)
    : undefined;

  const {
    counts,
    totalUnread,
    unreadConversations,
    soundEnabled,
    desktopEnabled,
    toggleSound,
    toggleDesktopNotifications,
    refreshUnread,
  } = useNotifications(
    user?._id || "",
    selectedId
  );

  return (
    <main className="h-dvh flex overflow-hidden bg-[#080b14] text-slate-100">

      {/* NAVIGATION RAIL */}

      <aside className="hidden md:flex w-[76px] shrink-0 bg-[#10131f] border-r border-white/5 flex-col items-center py-5">

        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
          <MessageCircle size={27} />
        </div>

        <nav className="flex flex-col gap-4 mt-10">

          <button
            title="Messages"
            aria-label="Messages"
            onClick={() => setMobileChat(false)}
            className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-500/20 text-violet-400 flex items-center justify-center"
          >
            <MessageSquare size={23} />
          </button>

          <button
            title="New chat or group"
            aria-label="New chat or group"
            onClick={() => setShowNewChat(true)}
            className="w-12 h-12 rounded-2xl text-slate-500 hover:bg-white/5 hover:text-white flex items-center justify-center"
          >
            <Users size={23} />
          </button>

          <button
            title="My profile"
            aria-label="My profile"
            onClick={() => setShowMyProfile(true)}
            className="w-12 h-12 rounded-2xl text-slate-500 hover:bg-white/5 hover:text-white flex items-center justify-center"
          >
            <Settings size={23} />
          </button>

        </nav>

        <div className="mt-auto flex flex-col items-center gap-5">

          <button
            aria-label="Logout"
            onClick={handleLogout}
            className="text-slate-500 hover:text-red-400 p-3"
          >
            <LogOut size={22} />
          </button>

          <button
            aria-label="Open my profile"
            onClick={() => setShowMyProfile(true)}
          >
            <Avatar
              name={user?.name || "User"}
              avatar={user?.avatar}
            />
          </button>

        </div>
      </aside>

      {/* CONVERSATION SIDEBAR */}

      <aside className={`${
        mobileChat ? "hidden md:flex" : "flex"
      } w-full md:w-[300px] xl:w-[340px] shrink-0 flex-col bg-[#101420] border-r border-white/5`}>

        <header className="p-5 border-b border-white/5">

          <div className="flex items-center gap-2 mb-6">

            <div className="md:hidden bg-violet-600 p-2 rounded-xl">
              <MessageCircle size={20} />
            </div>

            <h1 className="font-bold text-lg">
              ConnectHub
              <span className="text-violet-400"> Pro</span>
            </h1>

            <button
              aria-label="My profile"
              onClick={() => setShowMyProfile(true)}
              className="ml-auto md:hidden"
            >
              <Avatar
                name={user?.name || "User"}
                avatar={user?.avatar}
                size="sm"
              />
            </button>

          </div>

          <div className="flex items-center justify-between mb-5">

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold">
                  Messages
                </h2>

                <UnreadBadge
                  count={totalUnread}
                  size="lg"
                />
              </div>

              <div className={`flex items-center gap-1.5 text-xs mt-1 ${
                connected
                  ? "text-emerald-400"
                  : "text-amber-400"
              }`}>

                {connected
                  ? <Wifi size={13} />
                  : <WifiOff size={13} />
                }

                {connected
                  ? "Connected"
                  : "Live connection unavailable"
                }

              </div>
            </div>

            <button
              aria-label="New conversation"
              onClick={() => setShowNewChat(true)}
              className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20"
            >
              <Plus size={24} />
            </button>

          </div>

          <div className="grid grid-cols-2 gap-2 mb-4">

            <button
              type="button"
              onClick={() => void toggleSound()}
              aria-pressed={soundEnabled}
              className={`flex items-center justify-center gap-2 rounded-xl border px-2 py-2.5 text-xs transition-all ${
                soundEnabled
                  ? "bg-violet-500/15 border-violet-500/25 text-violet-300"
                  : "bg-white/[0.035] border-white/5 text-slate-500 hover:text-white"
              }`}
            >
              {soundEnabled
                ? <NotificationVolume size={16} />
                : <NotificationVolumeOff size={16} />
              }

              Sound {soundEnabled ? "On" : "Off"}
            </button>

            <button
              type="button"
              onClick={() => void toggleDesktopNotifications()}
              aria-pressed={desktopEnabled}
              className={`flex items-center justify-center gap-2 rounded-xl border px-2 py-2.5 text-xs transition-all ${
                desktopEnabled
                  ? "bg-violet-500/15 border-violet-500/25 text-violet-300"
                  : "bg-white/[0.035] border-white/5 text-slate-500 hover:text-white"
              }`}
            >
              {desktopEnabled
                ? <NotificationBell size={16} />
                : <NotificationBellOff size={16} />
              }

              Alerts {desktopEnabled ? "On" : "Off"}
            </button>

          </div>

          <div className="relative">

            <Search
              size={18}
              className="absolute left-4 top-3.5 text-slate-500"
            />

            <input
              aria-label="Search conversations"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search conversations..."
              className="w-full bg-white/[0.035] border border-white/5 rounded-xl pl-11 pr-4 py-3 text-sm outline-none focus:border-violet-500/50"
            />

          </div>
        </header>

        <div className="flex items-center justify-between px-5 py-4">

          <span className="text-xs uppercase tracking-widest text-slate-500 font-semibold">
            {unreadConversations > 0
              ? `${unreadConversations} unread chats`
              : "All conversations"}
          </span>

          <button
            aria-label="Refresh conversations"
            disabled={loading || loadingMore}
            onClick={() => {
              void loadConversations();
              void refreshUnread();
            }}
            className="text-slate-500 hover:text-violet-400"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
          </button>

        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-3">

          {loading ? (
            <div className="py-20 flex justify-center">
              <LoaderCircle className="animate-spin text-violet-400" />
            </div>
          ) : error ? (
            <div className="p-5 text-center">

              <p className="text-sm text-red-400">
                {error}
              </p>

              <button
                onClick={() => loadConversations()}
                className="text-violet-400 text-sm mt-4"
              >
                Try again
              </button>

            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center px-5 py-16">

              <MessageSquare
                size={35}
                className="mx-auto mb-5 text-violet-400"
              />

              <h3 className="font-semibold">
                {search
                  ? "No matching chats"
                  : "No conversations yet"
                }
              </h3>

              <p className="text-xs text-slate-500 mt-2">
                Find someone or create a group.
              </p>

              <button
                onClick={() => setShowNewChat(true)}
                className="mt-5 text-sm text-violet-400"
              >
                + Start new chat
              </button>

            </div>
          ) : (
            filtered.map((conversation) => (
              <button
                key={conversation._id}
                onClick={() => openConversation(conversation)}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl mb-1 text-left border transition-colors ${
                  selectedId === conversation._id
                    ? "bg-violet-500/10 border-violet-500/20"
                    : (counts[conversation._id] || 0) > 0
                      ? "bg-violet-500/[0.06] border-violet-500/10 hover:bg-violet-500/10"
                      : "border-transparent hover:bg-white/[0.035]"
                }`}
              >

                <div className="relative shrink-0">

                  <Avatar
                    name={getName(conversation)}
                    avatar={getAvatar(conversation)}
                  />

                  {conversation.type === "group" && (
                    <span className="absolute -bottom-1 -right-1 rounded-full bg-[#101420] border border-white/10 p-1">
                      <Users
                        size={12}
                        className="text-violet-400"
                      />
                    </span>
                  )}

                </div>

                <div className="flex-1 min-w-0">

                  <div className="flex items-center justify-between gap-2">

                    <p className={`text-sm truncate ${
                      (counts[conversation._id] || 0) > 0
                        ? "font-bold text-white"
                        : "font-medium text-slate-200"
                    }`}>
                      {getName(conversation)}
                    </p>

                    <span className="text-[10px] text-slate-500 shrink-0">
                      {formatTime(conversation.lastMessageAt)}
                    </span>

                  </div>

                  <div className="flex items-center gap-2 mt-1.5">

                    <p className={`flex-1 min-w-0 text-xs truncate ${
                      (counts[conversation._id] || 0) > 0
                        ? "text-slate-300 font-medium"
                        : "text-slate-500"
                    }`}>
                      {getPreview(conversation)}
                    </p>

                    <UnreadBadge
                      count={counts[conversation._id] || 0}
                      size="md"
                    />

                  </div>

                </div>
              </button>
            ))
          )}

          {!loading && !error && page < totalPages && (
            <button
              disabled={loadingMore}
              onClick={loadMore}
              className="w-full py-4 text-sm text-violet-400 flex items-center justify-center gap-2"
            >

              {loadingMore
                ? <LoaderCircle size={16} className="animate-spin" />
                : <ChevronDown size={16} />
              }

              Load more conversations
            </button>
          )}

        </div>

        <footer className="p-4 border-t border-white/5 flex items-center gap-3">

          <Avatar
            name={user?.name || "User"}
            avatar={user?.avatar}
            size="sm"
          />

          <div className="flex-1 min-w-0">

            <p className="text-sm font-medium truncate">
              {user?.name}
            </p>

            <p className="text-xs text-slate-500 truncate">
              @{user?.username}
            </p>

          </div>

          <button
            aria-label="Logout"
            onClick={handleLogout}
            className="p-2 text-slate-500 hover:text-red-400"
          >
            <LogOut size={18} />
          </button>

        </footer>

      </aside>

      {/* CHAT WORKSPACE */}

      <section className={`${
        mobileChat ? "flex" : "hidden md:flex"
      } flex-1 min-w-0 flex-col bg-[#0b0e18] relative`}>

        {!selected ? (
          <div className="flex-1 flex items-center justify-center auth-grid p-6">

            <div className="text-center max-w-md">

              <div className="relative w-28 h-28 mx-auto mb-8">

                <div className="absolute inset-0 bg-violet-600/20 blur-2xl rounded-full" />

                <div className="relative w-full h-full rounded-[32px] bg-gradient-to-br from-violet-500/20 to-indigo-500/10 border border-violet-500/20 flex items-center justify-center">

                  <MessageCircle
                    size={52}
                    className="text-violet-400"
                  />

                  <Sparkles
                    size={22}
                    className="absolute -top-2 -right-2 text-violet-300"
                  />

                </div>

              </div>

              <h2 className="text-3xl font-bold tracking-tight">
                Your conversations,
                <br />
                <span className="text-violet-400">
                  all in one place.
                </span>
              </h2>

              <p className="text-slate-500 text-sm mt-5 leading-relaxed">
                Connect with people and collaborate with your team.
              </p>

              <button
                onClick={() => setShowNewChat(true)}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 rounded-xl mt-8 text-sm font-semibold shadow-lg shadow-violet-600/20"
              >
                <Plus size={19} />
                Start a conversation
              </button>

            </div>

          </div>
        ) : (
          <>

            <header className="flex items-center gap-3 p-4 sm:px-6 border-b border-white/5 bg-[#101420] shrink-0">

              <button
                aria-label="Back to conversations"
                onClick={() => {
                  setMobileChat(false);
                  setSelectedId(null);
                  setShowProfile(false);
                }}
                className="md:hidden p-2 text-slate-400"
              >
                <ArrowLeft size={22} />
              </button>

              <Avatar
                name={getName(selected)}
                avatar={getAvatar(selected)}
              />

              <div className="flex-1 min-w-0">

                <h2 className="font-semibold truncate">
                  {getName(selected)}
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  {selected.type === "group"
                    ? `${selected.members.length} members`
                    : `@${otherUser?.username || "user"}`
                  }
                </p>

              </div>

              <button
                aria-label="Conversation details"
                title="Conversation details"
                onClick={() => setShowProfile(!showProfile)}
                className={`p-3 rounded-xl ${
                  showProfile
                    ? "bg-violet-500/10 text-violet-400"
                    : "text-slate-500 hover:bg-white/5"
                }`}
              >
                <PanelRight size={21} />
              </button>

            </header>

            {user && (
              <ChatWindow
                key={selected._id}
                conversation={selected}
                currentUserId={user._id}
                connected={connected}
                onMessageSent={updateMessagePreview}
              />
            )}

          </>
        )}

      </section>

      {/* GROUP MANAGEMENT PANEL */}

      {showProfile &&
        selected?.type === "group" &&
        user && (
          <GroupDetails
            key={selected._id}
            conversation={selected}
            currentUserId={user._id}
            onClose={() => setShowProfile(false)}
            onUpdated={upsertConversation}
            onLeft={removeConversation}
          />
        )}

      {/* PRIVATE CHAT DETAILS */}

      {showProfile &&
        selected?.type === "private" && (
          <aside className="fixed inset-y-0 right-0 z-30 w-full max-w-[320px] xl:static xl:w-[290px] shrink-0 bg-[#101420] border-l border-white/5 overflow-y-auto shadow-2xl">

            <header className="flex items-center justify-between p-5 border-b border-white/5">

              <h3 className="font-semibold">
                Chat details
              </h3>

              <button
                aria-label="Close details"
                onClick={() => setShowProfile(false)}
                className="p-2 text-slate-500 hover:text-white"
              >
                <X size={20} />
              </button>

            </header>

            <div className="p-6 text-center">

              <div className="flex justify-center mb-5">
                <Avatar
                  name={getName(selected)}
                  avatar={getAvatar(selected)}
                  size="xl"
                />
              </div>

              <h3 className="text-xl font-bold">
                {getName(selected)}
              </h3>

              <p className="text-sm text-violet-400 mt-2">
                @{otherUser?.username}
              </p>

              {otherUser?.bio && (
                <p className="text-sm text-slate-400 mt-4 break-words">
                  {otherUser.bio}
                </p>
              )}

            </div>

            <div className="p-5 border-t border-white/5">

              <h4 className="text-xs uppercase tracking-widest text-slate-500 mb-4">
                Members
              </h4>

              {selected.members.map((member) => (
                <div
                  key={member._id}
                  className="flex items-center gap-3 py-3"
                >

                  <Avatar
                    name={member.name}
                    avatar={member.avatar}
                    size="sm"
                  />

                  <div className="min-w-0">

                    <p className="text-sm truncate">
                      {member.name}
                      {member._id === user?._id ? " (You)" : ""}
                    </p>

                    <p className="text-xs text-slate-500 truncate">
                      @{member.username}
                    </p>

                  </div>

                </div>
              ))}

            </div>

            <div className="p-5 border-t border-white/5 flex gap-3 text-xs text-slate-500">

              <ShieldCheck
                size={20}
                className="text-violet-400 shrink-0"
              />

              Conversation access is restricted to its members.

            </div>

          </aside>
        )}

      {/* NEW CHAT MODAL */}

      {showNewChat && (
        <NewChatModal
          onClose={() => setShowNewChat(false)}
          onCreated={handleCreated}
        />
      )}

      {/* MY PROFILE SETTINGS */}

      {showMyProfile && (
        <ProfileSettings
          onClose={() => setShowMyProfile(false)}
          onLogout={handleLogout}
          soundEnabled={soundEnabled}
          desktopEnabled={desktopEnabled}
          onToggleSound={toggleSound}
          onToggleDesktop={toggleDesktopNotifications}
        />
      )}

    </main>
  );
}

