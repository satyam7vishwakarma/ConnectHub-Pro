
import {
  useEffect,
  useState,
  useRef,
} from "react";

import {
  X,
  Search,
  Users,
  UserRound,
  MessageCircle,
  LoaderCircle,
  Check,
  Plus,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import toast from "react-hot-toast";

import Avatar from "./Avatar";

import chatService from "../services/chatService";

import {
  getErrorMessage,
} from "../services/api";

import type {
  ChatUser,
  Conversation,
} from "../types/chat";

interface Props {
  onClose: () => void;
  onCreated: (
    conversation: Conversation
  ) => void;
}

export default function NewChatModal({
  onClose,
  onCreated,
}: Props) {
  const [mode, setMode] = useState<
    "private" | "group"
  >("private");

  const [search, setSearch] = useState("");

  const [groupName, setGroupName] =
    useState("");

  const [users, setUsers] =
    useState<ChatUser[]>([]);

  const [selectedMembers, setSelectedMembers] =
    useState<ChatUser[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [creating, setCreating] =
    useState(false);

  const [error, setError] =
    useState("");

  const creatingRef = useRef(false);

  /* ==========================================
     SEARCH USERS
  ========================================== */

  useEffect(() => {
    const query = search.trim();

    if (query.length < 2) {
      setUsers([]);
      setLoading(false);
      return;
    }

    let active = true;

    setLoading(true);
    setError("");

    const timer = setTimeout(async () => {
      try {
        const result =
          await chatService.searchUsers(query);

        if (active) {
          setUsers(result.users);
        }

      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  /* ==========================================
     ESCAPE KEY
  ========================================== */

  useEffect(() => {
    const handleKeyDown = (
      event: KeyboardEvent
    ) => {
      if (
        event.key === "Escape" &&
        !creatingRef.current
      ) {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [onClose]);

  /* ==========================================
     SWITCH MODE
  ========================================== */

  const changeMode = (
    value: "private" | "group"
  ) => {
    if (creatingRef.current) return;

    setMode(value);
    setError("");
  };

  /* ==========================================
     PRIVATE CONVERSATION
  ========================================== */

  const createPrivateChat = async (
    userId: string
  ) => {
    if (creatingRef.current) return;

    creatingRef.current = true;
    setCreating(true);
    setError("");

    try {
      const result =
        await chatService
          .createPrivateConversation(userId);

      toast.success("Conversation ready");

      onCreated(result.conversation);

    } catch (err) {
      const message = getErrorMessage(err);

      setError(message);
      toast.error(message);

    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  /* ==========================================
     SELECT GROUP MEMBERS
  ========================================== */

  const toggleMember = (
    user: ChatUser
  ) => {
    if (creatingRef.current) return;

    const alreadySelected =
      selectedMembers.some(
        (member) => member._id === user._id
      );

    if (alreadySelected) {
      setSelectedMembers((previous) =>
        previous.filter(
          (member) => member._id !== user._id
        )
      );

      return;
    }

    if (selectedMembers.length >= 99) {
      toast.error("Maximum 99 selected members");
      return;
    }

    setSelectedMembers((previous) => [
      ...previous,
      user,
    ]);
  };

  /* ==========================================
     CREATE GROUP
  ========================================== */

  const createGroup = async () => {
    if (creatingRef.current) return;

    const name = groupName.trim();

    if (
      name.length < 2 ||
      name.length > 100
    ) {
      toast.error(
        "Group name must contain 2-100 characters"
      );

      return;
    }

    if (!selectedMembers.length) {
      toast.error("Select at least one member");
      return;
    }

    creatingRef.current = true;

    setCreating(true);
    setError("");

    try {
      const result =
        await chatService.createGroup(
          name,

          selectedMembers.map(
            (member) => member._id
          )
        );

      toast.success(
        "Group created successfully"
      );

      onCreated(result.conversation);

    } catch (err) {
      const message = getErrorMessage(err);

      setError(message);
      toast.error(message);

    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={() => {
        if (!creatingRef.current) {
          onClose();
        }
      }}
    >

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-chat-title"
        onClick={(event) =>
          event.stopPropagation()
        }
        className="w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden rounded-3xl bg-[#141827] border border-white/10 shadow-2xl shadow-black/50"
      >

        {/* HEADER */}

        <header className="shrink-0 p-5 sm:p-6 border-b border-white/5">

          <div className="flex items-center gap-4">

            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20">

              {mode === "private" ? (
                <MessageCircle size={25} />
              ) : (
                <Users size={25} />
              )}

              <Sparkles
                size={15}
                className="absolute -top-1 -right-1 text-violet-200"
              />

            </div>

            <div className="flex-1 min-w-0">

              <h2
                id="new-chat-title"
                className="text-xl font-bold"
              >
                {mode === "private"
                  ? "New conversation"
                  : "Create a group"}
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                Connect and collaborate with others
              </p>

            </div>

            <button
              disabled={creating}
              aria-label="Close"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:bg-white/5 hover:text-white disabled:opacity-40"
            >
              <X size={23} />
            </button>

          </div>

          {/* PRIVATE / GROUP TABS */}

          <div className="grid grid-cols-2 gap-2 bg-[#0d101b] border border-white/5 rounded-2xl p-1.5 mt-6">

            <button
              type="button"
              disabled={creating}
              onClick={() =>
                changeMode("private")
              }
              className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium transition-all ${
                mode === "private"
                  ? "bg-violet-500/15 text-violet-300 border border-violet-500/20"
                  : "text-slate-500 border border-transparent hover:text-white"
              }`}
            >
              <UserRound size={17} />
              Private Chat
            </button>

            <button
              type="button"
              disabled={creating}
              onClick={() =>
                changeMode("group")
              }
              className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium transition-all ${
                mode === "group"
                  ? "bg-violet-500/15 text-violet-300 border border-violet-500/20"
                  : "text-slate-500 border border-transparent hover:text-white"
              }`}
            >
              <Users size={17} />
              Group Chat
            </button>

          </div>

        </header>

        {/* SCROLLABLE CONTENT */}

        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6">

          {mode === "group" && (
            <div className="mb-6">

              {/* GROUP AVATAR */}

              <div className="flex items-center gap-4 mb-6">

                <div className="w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/10 border border-violet-500/20 flex items-center justify-center">

                  <Users
                    size={30}
                    className="text-violet-400"
                  />

                </div>

                <div>
                  <h3 className="font-semibold text-sm">
                    Your new team
                  </h3>

                  <p className="text-xs text-slate-500 mt-1">
                    Create a space for conversations
                    and collaboration.
                  </p>
                </div>

              </div>

              {/* GROUP NAME */}

              <label
                htmlFor="group-name"
                className="block text-xs font-medium text-slate-400 mb-2"
              >
                Group name
              </label>

              <input
                id="group-name"
                value={groupName}
                maxLength={100}
                disabled={creating}
                placeholder="e.g. Development Team"
                onChange={(event) =>
                  setGroupName(event.target.value)
                }
                className="w-full rounded-xl bg-white/[0.035] border border-white/10 px-4 py-3.5 text-sm outline-none focus:border-violet-500/50 placeholder:text-slate-600"
              />

              <div className="flex justify-end mt-1.5">
                <span className="text-[10px] text-slate-600">
                  {groupName.length}/100
                </span>
              </div>

              {/* SELECTED MEMBERS */}

              <div className="mt-4">

                <div className="flex items-center justify-between mb-3">

                  <span className="text-xs font-medium text-slate-400">
                    Selected members
                  </span>

                  <span className="text-xs text-violet-400">
                    {selectedMembers.length}/99
                  </span>

                </div>

                {selectedMembers.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    Search below to add members.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">

                    {selectedMembers.map(
                      (member) => (
                        <button
                          key={member._id}
                          disabled={creating}
                          onClick={() =>
                            toggleMember(member)
                          }
                          className="flex items-center gap-2 bg-violet-500/10 border border-violet-500/20 rounded-full px-3 py-1.5 text-xs text-violet-300"
                        >

                          <span className="max-w-28 truncate">
                            {member.name}
                          </span>

                          <X size={13} />

                        </button>
                      )
                    )}

                  </div>
                )}

              </div>

            </div>
          )}

          {/* SEARCH USERS */}

          <label
            htmlFor="member-search"
            className="block text-xs font-medium text-slate-400 mb-2"
          >
            {mode === "private"
              ? "Find a user"
              : "Add group members"}
          </label>

          <div className="relative">

            <Search
              size={19}
              className="absolute left-4 top-3.5 text-slate-500"
            />

            <input
              id="member-search"
              autoFocus
              value={search}
              maxLength={60}
              disabled={creating}
              placeholder="Search name or username..."
              onChange={(event) => {
                setSearch(event.target.value);
                setUsers([]);
                setError("");
                setLoading(
                  event.target.value.trim().length >= 2
                );
              }}
              className="w-full bg-[#0d101b] border border-white/10 rounded-xl pl-12 pr-4 py-3.5 text-sm outline-none focus:border-violet-500/50"
            />

          </div>

          {/* ERROR MESSAGE */}

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
              {error}
            </div>
          )}

          {/* USER RESULTS */}

          <div className="mt-4">

            {loading ? (
              <div className="flex items-center justify-center py-10">

                <LoaderCircle
                  size={25}
                  className="animate-spin text-violet-400"
                />

              </div>
            ) : search.trim().length < 2 ? (
              <div className="text-center py-9">

                <Search
                  size={30}
                  className="mx-auto text-slate-700 mb-3"
                />

                <p className="text-xs text-slate-500">
                  Enter at least 2 characters
                  to search.
                </p>

              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-9">

                <Users
                  size={30}
                  className="mx-auto text-slate-700 mb-3"
                />

                <p className="text-sm text-slate-400">
                  No users found
                </p>

                <p className="text-xs text-slate-600 mt-1">
                  Try a different name or username.
                </p>

              </div>
            ) : (
              <div className="space-y-1">

                {users.map((user) => {
                  const selected =
                    selectedMembers.some(
                      (member) =>
                        member._id === user._id
                    );

                  return (
                    <button
                      key={user._id}
                      type="button"
                      disabled={creating}
                      aria-pressed={
                        mode === "group"
                          ? selected
                          : undefined
                      }
                      onClick={() => {
                        if (mode === "private") {
                          void createPrivateChat(
                            user._id
                          );
                        } else {
                          toggleMember(user);
                        }
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left border transition-all disabled:opacity-50 ${
                        mode === "group" && selected
                          ? "bg-violet-500/10 border-violet-500/20"
                          : "border-transparent hover:bg-white/5"
                      }`}
                    >

                      <Avatar
                        name={user.name}
                        avatar={user.avatar}
                      />

                      <div className="flex-1 min-w-0">

                        <p className="font-medium text-sm truncate">
                          {user.name}
                        </p>

                        <p className="text-xs text-slate-500 truncate mt-1">
                          @{user.username}
                        </p>

                      </div>

                      {mode === "private" ? (
                        <ArrowRight
                          size={18}
                          className="text-violet-400"
                        />
                      ) : (
                        <div
                          className={`w-7 h-7 rounded-full border flex items-center justify-center ${
                            selected
                              ? "bg-violet-600 border-violet-500 text-white"
                              : "border-white/10 text-slate-500"
                          }`}
                        >

                          {selected ? (
                            <Check size={16} />
                          ) : (
                            <Plus size={15} />
                          )}

                        </div>
                      )}

                    </button>
                  );
                })}

              </div>
            )}

          </div>

        </div>

        {/* FOOTER */}

        <footer className="shrink-0 p-5 sm:p-6 border-t border-white/5 bg-[#111522]">

          {mode === "group" ? (
            <>

              <div className="flex items-center justify-between mb-4 text-xs">

                <span className="text-slate-500">
                  Total group members
                </span>

                <span className="text-violet-300 font-medium">
                  {selectedMembers.length + 1}
                  {" "}including you
                </span>

              </div>

              <button
                type="button"
                disabled={
                  creating ||
                  groupName.trim().length < 2 ||
                  selectedMembers.length === 0
                }
                onClick={createGroup}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold shadow-lg shadow-violet-600/20 disabled:opacity-40 disabled:cursor-not-allowed"
              >

                {creating ? (
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <Users size={19} />
                )}

                {creating
                  ? "Creating group..."
                  : "Create Group"}

              </button>

              <p className="text-[11px] text-slate-600 text-center mt-3">
                You will become the group administrator.
              </p>

            </>
          ) : (
            <div className="flex items-center justify-center gap-2 text-xs text-slate-500">

              {creating ? (
                <LoaderCircle
                  size={16}
                  className="animate-spin text-violet-400"
                />
              ) : (
                <MessageCircle
                  size={16}
                  className="text-violet-400"
                />
              )}

              {creating
                ? "Opening conversation..."
                : "Select a user to start chatting"}

            </div>
          )}

        </footer>

      </section>

    </div>
  );
}
