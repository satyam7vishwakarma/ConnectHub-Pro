
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import socket from "../services/socket";
import api from "../services/api";

export interface MemberPresence {
  userId: string;
  status: "online" | "offline";
  lastSeen: string;
}

export interface ReadReceipt {
  conversationId: string;
  userId: string;
  messageId: string;
  throughCreatedAt: string;
  readAt: string;
  modifiedCount: number;
}

interface TypingEvent {
  conversationId: string;
  userId: string;
  socketId: string;
  username: string;
  isTyping: boolean;
}

interface TypingMember extends TypingEvent {
  expiresAt: number;
}

interface PresenceResponse {
  success: boolean;
  conversationId: string;
  presence: MemberPresence[];
}

export default function useChatActivity(
  conversationId: string,
  currentUserId: string,
  connected: boolean
) {
  const [presence, setPresence] =
    useState<MemberPresence[]>([]);

  const [typingMembers, setTypingMembers] =
    useState<TypingMember[]>([]);

  const lastTypingAt = useRef(0);

  const typingTimer =
    useRef<ReturnType<typeof setTimeout> | null>(
      null
    );

  const isTyping = useRef(false);

  /* ==========================================
     ONLINE PRESENCE
  ========================================== */

  useEffect(() => {
    let active = true;

    if (!connected) {
      setPresence([]);
      return;
    }

    const fetchPresence = () => {
      if (!socket.connected) return;

      socket.timeout(5000).emit(
        "presence:get",
        { conversationId },
        (
          error: Error | null,
          response: PresenceResponse
        ) => {
          if (
            active &&
            !error &&
            response?.success &&
            response.conversationId ===
              conversationId
          ) {
            setPresence(response.presence);
          }
        }
      );
    };

    fetchPresence();

    const interval = setInterval(
      fetchPresence,
      5000
    );

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [conversationId, connected]);

  /* ==========================================
     RECEIVE TYPING STATUS
  ========================================== */

  useEffect(() => {
    const handleTyping = (
      event: TypingEvent
    ) => {
      if (
        event.conversationId !== conversationId ||
        event.userId === currentUserId
      ) {
        return;
      }

      setTypingMembers((previous) => {
        const filtered = previous.filter(
          (member) =>
            member.socketId !== event.socketId
        );

        if (!event.isTyping) {
          return filtered;
        }

        return [
          ...filtered,
          {
            ...event,
            expiresAt: Date.now() + 5000,
          },
        ];
      });
    };

    const clearTyping = () => {
      setTypingMembers([]);
    };

    socket.on("typing:update", handleTyping);
    socket.on("disconnect", clearTyping);

    const interval = setInterval(() => {
      setTypingMembers((previous) =>
        previous.filter(
          (member) =>
            member.expiresAt > Date.now()
        )
      );
    }, 1000);

    return () => {
      socket.off("typing:update", handleTyping);
      socket.off("disconnect", clearTyping);

      clearInterval(interval);
    };
  }, [conversationId, currentUserId]);

  /* ==========================================
     STOP TYPING
  ========================================== */

  const stopTyping = useCallback(() => {
    if (typingTimer.current) {
      clearTimeout(typingTimer.current);
      typingTimer.current = null;
    }

    if (
      isTyping.current &&
      socket.connected
    ) {
      socket.volatile.emit("typing:set", {
        conversationId,
        isTyping: false,
      });
    }

    isTyping.current = false;
    lastTypingAt.current = 0;
  }, [conversationId]);

  /* ==========================================
     SEND TYPING STATUS
  ========================================== */

  const notifyTyping = useCallback(
    (value: string) => {
      if (!value.trim()) {
        stopTyping();
        return;
      }

      if (!socket.connected) return;

      const now = Date.now();

      if (
        now - lastTypingAt.current >= 1200
      ) {
        socket.volatile.emit("typing:set", {
          conversationId,
          isTyping: true,
        });

        isTyping.current = true;
        lastTypingAt.current = now;
      }

      if (typingTimer.current) {
        clearTimeout(typingTimer.current);
      }

      typingTimer.current = setTimeout(
        stopTyping,
        2200
      );
    },
    [conversationId, stopTyping]
  );

  useEffect(() => {
    return () => stopTyping();
  }, [stopTyping]);

  /* ==========================================
     MARK MESSAGES AS READ
  ========================================== */

  const markAsRead = useCallback(
    async (messageId: string) => {
      const response = await api.patch<{
        success: boolean;
        receipt: ReadReceipt;
      }>(
        `/conversations/${conversationId}/read`,
        { messageId }
      );

      return response.data.receipt;
    },
    [conversationId]
  );

  const typingUsers = Array.from(
    new Map(
      typingMembers.map((member) => [
        member.userId,
        member,
      ])
    ).values()
  );

  return {
    presence,
    typingUsers,
    notifyTyping,
    stopTyping,
    markAsRead,
  };
}
