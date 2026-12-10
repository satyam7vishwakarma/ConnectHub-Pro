
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  MoreHorizontal,
  Reply,
  Pencil,
  Copy,
  Trash2,
} from "lucide-react";

import toast from "react-hot-toast";

import type {
  Message,
} from "../types/chat";

interface Props {
  message: Message;
  own: boolean;
  onReply: (message: Message) => void;
  onEdit: (message: Message) => void;
  onDelete: (message: Message) => void;
}

export default function MessageActions({
  message,
  own,
  onReply,
  onEdit,
  onDelete,
}: Props) {
  const [open, setOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const closeOutside = (event: MouseEvent) => {
      if (
        !menuRef.current?.contains(
          event.target as Node
        )
      ) {
        setOpen(false);
      }
    };

    const closeOnEscape = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      closeOutside
    );

    document.addEventListener(
      "keydown",
      closeOnEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        closeOutside
      );

      document.removeEventListener(
        "keydown",
        closeOnEscape
      );
    };
  }, [open]);

  const copyMessage = async () => {
    setOpen(false);

    try {
      await navigator.clipboard.writeText(
        message.content
      );

      toast.success("Message copied");

    } catch {
      toast.error("Unable to copy message");
    }
  };

  if (message.isDeleted) {
    return null;
  }

  const buttonClass =
    "w-full flex items-center gap-3 px-3 py-2.5 text-xs rounded-lg hover:bg-white/10 transition-colors text-left";

  return (
    <div
      ref={menuRef}
      className="relative flex justify-end"
    >

      <button
        type="button"
        aria-label="Message actions"
        aria-expanded={open}
        title="Message actions"
        onClick={() => setOpen(!open)}
        className="p-1 rounded-lg opacity-60 hover:opacity-100 hover:bg-white/10 transition-all"
      >
        <MoreHorizontal size={17} />
      </button>

      {open && (
        <div className="mt-1 w-44 bg-[#1b2030] text-slate-200 border border-white/10 rounded-xl shadow-xl p-1.5">

          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setOpen(false);
              onReply(message);
            }}
          >
            <Reply
              size={16}
              className="text-violet-400"
            />

            Reply
          </button>

          {own && message.type === "text" && (
            <button
              type="button"
              className={buttonClass}
              onClick={() => {
                setOpen(false);
                onEdit(message);
              }}
            >
              <Pencil
                size={15}
                className="text-violet-400"
              />

              Edit message
            </button>
          )}

          {!!message.content && (
            <button
              type="button"
              className={buttonClass}
              onClick={copyMessage}
            >
              <Copy
                size={15}
                className="text-violet-400"
              />

              Copy text
            </button>
          )}

          {own && (
            <>
              <div className="h-px bg-white/10 my-1" />

              <button
                type="button"
                className={`${buttonClass} text-red-400`}
                onClick={() => {
                  setOpen(false);
                  onDelete(message);
                }}
              >
                <Trash2 size={15} />

                Delete for everyone
              </button>
            </>
          )}

        </div>
      )}

    </div>
  );
}
