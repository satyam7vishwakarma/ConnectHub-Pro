import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import toast from "react-hot-toast";
import socket from "../services/socket";
import notificationService from "../services/notificationService";

import type { Message } from "../types/chat";

const APP_TITLE =
  "ConnectHub Pro | Connect. Chat. Collaborate.";

const SOUND_KEY = "connecthub_notification_sound";
const DESKTOP_KEY = "connecthub_desktop_notifications";

export default function useNotifications(
  currentUserId: string,
  selectedConversationId: string | null
) {
  const [counts, setCounts] =
    useState<Record<string, number>>({});

  const [totalUnread, setTotalUnread] =
    useState(0);

  const [unreadConversations, setUnreadConversations] =
    useState(0);

  const [soundEnabled, setSoundEnabled] =
    useState(() =>
      localStorage.getItem(SOUND_KEY) === "true"
    );

  const [desktopEnabled, setDesktopEnabled] =
    useState(() =>
      typeof Notification !== "undefined" &&
      Notification.permission === "granted" &&
      localStorage.getItem(DESKTOP_KEY) === "true"
    );

  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const versionRef = useRef(0);
  const seenMessages = useRef(new Set<string>());

  const refreshUnread = useCallback(async () => {
    if (!currentUserId) return;

    const version = ++versionRef.current;

    try {
      const result =
        await notificationService.getUnreadCounts();

      if (
        !activeRef.current ||
        version !== versionRef.current
      ) return;

      const nextCounts: Record<string, number> = {};

      for (const item of result.counts) {
        nextCounts[item.conversationId] =
          item.unreadCount;
      }

      setCounts(nextCounts);
      setTotalUnread(result.totalUnread);
      setUnreadConversations(result.unreadConversations);

    } catch {
      // Preserve counts during network failures.
    }
  }, [currentUserId]);

  const scheduleRefresh = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void refreshUnread();
    }, 500);
  }, [refreshUnread]);

  const playSound = useCallback(() => {
    const context = audioRef.current;

    if (!context || context.state !== "running") {
      return;
    }

    try {
      const now = context.currentTime;

      [660, 880].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + index * 0.12;

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.001, start);

        gain.gain.exponentialRampToValueAtTime(
          0.12,
          start + 0.02
        );

        gain.gain.exponentialRampToValueAtTime(
          0.001,
          start + 0.18
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };

        oscillator.start(start);
        oscillator.stop(start + 0.2);
      });

    } catch {
      // Browser audio restrictions.
    }
  }, []);

  const toggleSound = useCallback(async () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      localStorage.setItem(SOUND_KEY, "false");

      toast.success("Notification sound disabled");
      return;
    }

    try {
      if (!audioRef.current) {
        audioRef.current = new AudioContext();
      }

      await audioRef.current.resume();

      setSoundEnabled(true);
      localStorage.setItem(SOUND_KEY, "true");

      playSound();

      toast.success("Notification sound enabled");

    } catch {
      toast.error("Browser audio is unavailable");
    }
  }, [soundEnabled, playSound]);

  const toggleDesktopNotifications =
    useCallback(async () => {
      if (desktopEnabled) {
        setDesktopEnabled(false);
        localStorage.setItem(DESKTOP_KEY, "false");

        toast.success("Desktop notifications disabled");
        return;
      }

      if (typeof Notification === "undefined") {
        toast.error("Browser notifications not supported");
        return;
      }

      try {
        const permission =
          await Notification.requestPermission();

        if (permission !== "granted") {
          toast.error("Notification permission not granted");
          return;
        }

        setDesktopEnabled(true);
        localStorage.setItem(DESKTOP_KEY, "true");

        toast.success("Desktop notifications enabled");

      } catch {
        toast.error("Unable to enable notifications");
      }
    }, [desktopEnabled]);

  useEffect(() => {
    activeRef.current = true;

    setCounts({});
    setTotalUnread(0);
    setUnreadConversations(0);

    seenMessages.current.clear();

    void refreshUnread();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshUnread();
      }
    }, 30000);

    return () => {
      activeRef.current = false;
      versionRef.current++;

      window.clearInterval(interval);

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [refreshUnread]);

  useEffect(() => {
    if (!soundEnabled) return;

    const unlockAudio = () => {
      try {
        if (!audioRef.current) {
          audioRef.current = new AudioContext();
        }

        void audioRef.current.resume().catch(() => {});
      } catch {
        // Audio unavailable.
      }
    };

    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, [soundEnabled]);

  useEffect(() => {
    const handleNewMessage = (message: Message) => {
      scheduleRefresh();

      if (
        message.sender === currentUserId ||
        message.isDeleted ||
        seenMessages.current.has(message._id)
      ) return;

      seenMessages.current.add(message._id);

      if (seenMessages.current.size > 500) {
        const first =
          seenMessages.current.values().next().value;

        if (first) {
          seenMessages.current.delete(first);
        }
      }

      const visible =
        document.visibilityState === "visible" &&
        document.hasFocus();

      const activeConversation =
        message.conversation === selectedConversationId;

      if (visible && activeConversation) return;

      if (soundEnabled) {
        playSound();
      }

      if (visible) {
        toast("You received a new message", {
          icon: "💬",
          duration: 2500,
        });
      }

      if (
        !visible &&
        desktopEnabled &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        try {
          const notification = new Notification(
            "ConnectHub Pro",
            {
              body: "You received a new message",
              tag: message.conversation,
            }
          );

          notification.onclick = () => {
            window.focus();
            notification.close();
          };

        } catch {
          // Browser notification restrictions.
        }
      }
    };

    const handleRefresh = () => {
      scheduleRefresh();
    };

    socket.on("message:new", handleNewMessage);
    socket.on("message:read", handleRefresh);
    socket.on("message:updated", handleRefresh);
    socket.on("conversation:updated", handleRefresh);
    socket.on("conversation:removed", handleRefresh);
    socket.on("connection:ready", handleRefresh);

    window.addEventListener("focus", handleRefresh);

    document.addEventListener(
      "visibilitychange",
      handleRefresh
    );

    return () => {
      socket.off("message:new", handleNewMessage);
      socket.off("message:read", handleRefresh);
      socket.off("message:updated", handleRefresh);
      socket.off("conversation:updated", handleRefresh);
      socket.off("conversation:removed", handleRefresh);
      socket.off("connection:ready", handleRefresh);

      window.removeEventListener("focus", handleRefresh);

      document.removeEventListener(
        "visibilitychange",
        handleRefresh
      );
    };
  }, [
    currentUserId,
    selectedConversationId,
    soundEnabled,
    desktopEnabled,
    playSound,
    scheduleRefresh,
  ]);

  useEffect(() => {
    document.title = totalUnread > 0
      ? `(${totalUnread}) ${APP_TITLE}`
      : APP_TITLE;

    return () => {
      document.title = APP_TITLE;
    };
  }, [totalUnread]);

  useEffect(() => {
    return () => {
      const context = audioRef.current;
      audioRef.current = null;

      if (context) {
        void context.close().catch(() => {});
      }
    };
  }, []);

  return {
    counts,
    totalUnread,
    unreadConversations,
    soundEnabled,
    desktopEnabled,
    toggleSound,
    toggleDesktopNotifications,
    refreshUnread,
  };
}
