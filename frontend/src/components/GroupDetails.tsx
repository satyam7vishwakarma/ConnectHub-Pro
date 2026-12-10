
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  Pencil,
  UserPlus,
  ShieldCheck,
  UserMinus,
  LogOut,
  Search,
  Check,
  LoaderCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import Avatar from "./Avatar";

import groupService from "../services/groupService";
import chatService from "../services/chatService";

import { getErrorMessage } from "../services/api";

import type {
  GroupAction,
} from "../services/groupService";

import type {
  Conversation,
  ChatUser,
} from "../types/chat";

interface Props {
  conversation: Conversation;
  currentUserId: string;
  onClose: () => void;
  onUpdated: (conversation: Conversation) => void;
  onLeft: (conversationId: string) => void;
}

export default function GroupDetails({
  conversation,
  currentUserId,
  onClose,
  onUpdated,
  onLeft,
}: Props) {
  const [mode, setMode] = useState<
    "details" | "rename" | "add"
  >("details");

  const [name, setName] = useState(
    conversation.name
  );

  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [selected, setSelected] = useState<ChatUser[]>([]);

  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [confirmation, setConfirmation] = useState<{
    text: string;
    data: GroupAction;
  } | null>(null);

  const busyRef = useRef(false);

  const isAdmin = conversation.admins.includes(
    currentUserId
  );

  useEffect(() => {
    const query = search.trim();

    if (mode !== "add" || query.length < 2) {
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
          setUsers(
            result.users.filter(
              (user) =>
                !conversation.members.some(
                  (member) => member._id === user._id
                )
            )
          );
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
  }, [search, mode, conversation.members]);

  const manage = async (data: GroupAction) => {
    if (busyRef.current) return;

    busyRef.current = true;

    setBusy(true);
    setError("");

    try {
      const result = await groupService.manage(
        conversation._id,
        data
      );

      toast.success(result.message);

      setConfirmation(null);

      if (result.left) {
        onLeft(conversation._id);
        return;
      }

      if (result.conversation) {
        onUpdated(result.conversation);
      }

      setMode("details");
      setSelected([]);
      setSearch("");

    } catch (err) {
      const message = getErrorMessage(err);

      setError(message);
      toast.error(message);

    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const toggleUser = (user: ChatUser) => {
    setSelected((previous) => {
      if (
        previous.some(
          (item) => item._id === user._id
        )
      ) {
        return previous.filter(
          (item) => item._id !== user._id
        );
      }

      if (
        previous.length +
          conversation.members.length >= 100
      ) {
        return previous;
      }

      return [...previous, user];
    });
  };

  return (
    <aside className="fixed inset-y-0 right-0 z-30 w-full max-w-[350px] xl:static xl:w-[320px] shrink-0 bg-[#101420] border-l border-white/5 flex flex-col shadow-2xl">

      <header className="flex items-center justify-between p-5 border-b border-white/5">
        <h2 className="font-bold">
          Group details
        </h2>

        <button
          disabled={busy}
          onClick={onClose}
          aria-label="Close group details"
          className="text-slate-500 hover:text-white"
        >
          <X size={22} />
        </button>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto">

        <div className="p-6 text-center">

          <div className="flex justify-center mb-5">
            <Avatar
              name={conversation.name}
              avatar={conversation.avatar}
              size="xl"
            />
          </div>

          <h3 className="text-xl font-bold break-words">
            {conversation.name}
          </h3>

          <p className="text-xs text-slate-500 mt-2">
            {conversation.members.length} members
          </p>

          {isAdmin && (
            <div className="inline-flex items-center gap-2 bg-violet-500/10 text-violet-400 px-3 py-1.5 rounded-full text-xs mt-4">
              <ShieldCheck size={15} />
              Group administrator
            </div>
          )}

        </div>

        {isAdmin && (
          <div className="grid grid-cols-2 gap-3 px-5 pb-5">

            <button
              disabled={busy}
              onClick={() => {
                setName(conversation.name);
                setMode("rename");
                setError("");
              }}
              className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col items-center gap-2 text-xs"
            >
              <Pencil
                size={20}
                className="text-violet-400"
              />
              Rename
            </button>

            <button
              disabled={busy}
              onClick={() => {
                setMode("add");
                setError("");
              }}
              className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col items-center gap-2 text-xs"
            >
              <UserPlus
                size={20}
                className="text-violet-400"
              />
              Add members
            </button>

          </div>
        )}

        {error && (
          <p className="mx-5 mb-4 text-xs text-red-400 bg-red-500/10 p-3 rounded-xl">
            {error}
          </p>
        )}

        {mode === "rename" && isAdmin && (
          <div className="mx-5 mb-5 p-4 rounded-2xl bg-white/5 border border-white/10">

            <label className="text-xs text-slate-400">
              New group name
            </label>

            <input
              value={name}
              maxLength={100}
              disabled={busy}
              onChange={(event) =>
                setName(event.target.value)
              }
              className="w-full mt-3 bg-[#0b0e18] rounded-xl p-3 text-sm outline-none border border-white/10"
            />

            <div className="flex gap-2 mt-4">

              <button
                disabled={busy}
                onClick={() => setMode("details")}
                className="flex-1 text-xs text-slate-400"
              >
                Cancel
              </button>

              <button
                disabled={busy || name.trim().length < 2}
                onClick={() =>
                  manage({
                    action: "rename",
                    name: name.trim(),
                  })
                }
                className="flex-1 bg-violet-600 rounded-xl py-2.5 text-xs disabled:opacity-40"
              >
                Save
              </button>

            </div>
          </div>
        )}

        {mode === "add" && isAdmin && (
          <div className="mx-5 mb-5 p-4 rounded-2xl bg-white/5 border border-white/10">

            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-semibold">
                Add members
              </h4>

              <button
                disabled={busy}
                onClick={() => setMode("details")}
                aria-label="Cancel adding members"
              >
                <X size={17} />
              </button>
            </div>

            <div className="relative">

              <Search
                size={16}
                className="absolute left-3 top-3.5 text-slate-500"
              />

              <input
                value={search}
                maxLength={60}
                disabled={busy}
                placeholder="Search users..."
                onChange={(event) => {
                  setSearch(event.target.value);
                  setUsers([]);
                }}
                className="w-full bg-[#0b0e18] rounded-xl pl-9 pr-3 py-3 text-xs outline-none"
              />

            </div>

            <div className="flex flex-wrap gap-1.5 my-3">
              {selected.map((user) => (
                <button
                  key={user._id}
                  disabled={busy}
                  onClick={() => toggleUser(user)}
                  className="bg-violet-500/15 text-violet-300 rounded-full px-2.5 py-1 text-xs flex items-center gap-1"
                >
                  {user.name}
                  <X size={12} />
                </button>
              ))}
            </div>

            {loading ? (
              <LoaderCircle className="animate-spin mx-auto my-4 text-violet-400" />
            ) : (
              <div className="max-h-48 overflow-y-auto">

                {users.map((user) => (
                  <button
                    key={user._id}
                    disabled={busy}
                    onClick={() => toggleUser(user)}
                    className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-white/5"
                  >

                    <Avatar
                      name={user.name}
                      avatar={user.avatar}
                      size="sm"
                    />

                    <span className="flex-1 text-left text-xs truncate">
                      {user.name}
                    </span>

                    {selected.some(
                      (item) => item._id === user._id
                    ) ? (
                      <Check
                        size={16}
                        className="text-violet-400"
                      />
                    ) : (
                      <UserPlus
                        size={16}
                        className="text-slate-500"
                      />
                    )}

                  </button>
                ))}

                {search.trim().length >= 2 &&
                  users.length === 0 && (
                    <p className="text-xs text-slate-500 py-3">
                      No available users found.
                    </p>
                  )}

              </div>
            )}

            <button
              disabled={busy || selected.length === 0}
              onClick={() =>
                manage({
                  action: "add",
                  memberIds: selected.map(
                    (user) => user._id
                  ),
                })
              }
              className="w-full mt-4 bg-violet-600 rounded-xl py-3 text-xs font-semibold disabled:opacity-40"
            >
              Add {selected.length} members
            </button>

          </div>
        )}

        <div className="p-5 border-t border-white/5">

          <h4 className="text-xs text-slate-500 uppercase tracking-widest font-semibold mb-4">
            Group members
          </h4>

          {conversation.members.map((member) => {
            const admin =
              conversation.admins.includes(member._id);

            const own =
              member._id === currentUserId;

            return (
              <div
                key={member._id}
                className="flex items-center gap-3 py-3"
              >

                <Avatar
                  name={member.name}
                  avatar={member.avatar}
                  size="sm"
                />

                <div className="flex-1 min-w-0">

                  <p className="text-sm font-medium truncate">
                    {member.name}
                    {own ? " (You)" : ""}
                  </p>

                  <p className={`text-xs mt-1 ${
                    admin
                      ? "text-violet-400"
                      : "text-slate-500"
                  }`}>
                    {admin ? "Group admin" : "Member"}
                  </p>

                </div>

                {admin && (
                  <ShieldCheck
                    size={18}
                    className="text-violet-400"
                  />
                )}

                {isAdmin && !own && !admin && (
                  <div className="flex gap-1">

                    <button
                      disabled={busy}
                      title="Promote to admin"
                      aria-label={`Promote ${member.name}`}
                      onClick={() =>
                        setConfirmation({
                          text: `Make ${member.name} a group admin?`,
                          data: {
                            action: "promote",
                            memberId: member._id,
                          },
                        })
                      }
                      className="p-2 text-violet-400 hover:bg-violet-500/10 rounded-lg"
                    >
                      <ShieldCheck size={16} />
                    </button>

                    <button
                      disabled={busy}
                      title="Remove member"
                      aria-label={`Remove ${member.name}`}
                      onClick={() =>
                        setConfirmation({
                          text: `Remove ${member.name} from this group?`,
                          data: {
                            action: "remove",
                            memberId: member._id,
                          },
                        })
                      }
                      className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg"
                    >
                      <UserMinus size={16} />
                    </button>

                  </div>
                )}

              </div>
            );
          })}

        </div>

        {confirmation && (
          <div className="mx-5 mb-5 p-4 rounded-xl border border-white/10 bg-[#1b2030]">

            <p className="text-sm">
              {confirmation.text}
            </p>

            <div className="flex gap-3 mt-4">

              <button
                disabled={busy}
                onClick={() => setConfirmation(null)}
                className="flex-1 text-xs text-slate-400"
              >
                Cancel
              </button>

              <button
                disabled={busy}
                onClick={() => manage(confirmation.data)}
                className="flex-1 bg-violet-600 rounded-lg py-2.5 text-xs"
              >
                {busy ? "Updating..." : "Confirm"}
              </button>

            </div>

          </div>
        )}

      </div>

      <footer className="p-5 border-t border-white/5">

        <button
          disabled={busy}
          onClick={() =>
            setConfirmation({
              text: "Are you sure you want to leave this group?",
              data: { action: "leave" },
            })
          }
          className="w-full flex items-center justify-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl py-3 text-sm"
        >
          <LogOut size={18} />
          Leave group
        </button>

      </footer>

    </aside>
  );
}
