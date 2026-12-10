
import {
  useEffect,
  useRef,
  useState,
} from "react";

import type { ChangeEvent, FormEvent } from "react";

import {
  X,
  Camera,
  UserRound,
  LockKeyhole,
  Bell,
  ShieldCheck,
  LogOut,
  Mail,
  AtSign,
  Save,
  Eye,
  EyeOff,
  LoaderCircle,
  Trash2,
  Volume2,
  VolumeX,
  BellOff,
  CheckCircle2,
} from "lucide-react";

import { motion } from "motion/react";
import toast from "react-hot-toast";

import Avatar from "./Avatar";
import profileService from "../services/profileService";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";

interface Props {
  onClose: () => void;
  onLogout: () => void;
  soundEnabled: boolean;
  desktopEnabled: boolean;
  onToggleSound: () => void | Promise<void>;
  onToggleDesktop: () => void | Promise<void>;
}

type Tab =
  | "profile"
  | "security"
  | "notifications"
  | "account";

const tabs = [
  {
    id: "profile" as const,
    label: "Profile",
    icon: UserRound,
  },
  {
    id: "security" as const,
    label: "Security",
    icon: LockKeyhole,
  },
  {
    id: "notifications" as const,
    label: "Alerts",
    icon: Bell,
  },
  {
    id: "account" as const,
    label: "Account",
    icon: ShieldCheck,
  },
];

const inputClass =
  "w-full rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3 text-sm outline-none focus:border-violet-500/60 transition-colors disabled:opacity-50";

const buttonClass =
  "w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold shadow-lg shadow-violet-500/15 disabled:opacity-50 disabled:cursor-not-allowed";

export default function ProfileSettings({
  onClose,
  onLogout,
  soundEnabled,
  desktopEnabled,
  onToggleSound,
  onToggleDesktop,
}: Props) {
  const { user, refreshUser } = useAuth();

  const [tab, setTab] = useState<Tab>("profile");

  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPasswords, setShowPasswords] =
    useState(false);

  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !busyRef.current
      ) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [onClose]);

  const startAction = () => {
    if (busyRef.current) return false;

    busyRef.current = true;
    setBusy(true);

    return true;
  };

  const finishAction = () => {
    busyRef.current = false;
    setBusy(false);
  };

  const saveProfile = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (name.trim().length < 2) {
      toast.error("Name must have at least 2 characters");
      return;
    }

    if (name.trim().length > 60 || bio.length > 250) {
      toast.error("Profile information is too long");
      return;
    }

    if (!startAction()) return;

    try {
      const result =
        await profileService.updateProfile({
          name: name.trim(),
          bio: bio.trim(),
        });

      await refreshUser();

      setName(result.user.name);
      setBio(result.user.bio || "");

      toast.success("Profile updated successfully");

    } catch (error) {
      toast.error(getErrorMessage(error));

    } finally {
      finishAction();
    }
  };

  const uploadPhoto = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type)
    ) {
      toast.error("Select a JPG, PNG or WebP image");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must not exceed 2 MB");
      return;
    }

    if (!startAction()) return;

    try {
      await profileService.uploadAvatar(file);

      await refreshUser();

      toast.success("Profile photo updated");

    } catch (error) {
      toast.error(getErrorMessage(error));

    } finally {
      finishAction();
    }
  };

  const removePhoto = async () => {
    if (
      !window.confirm("Remove your profile photo?")
    ) return;

    if (!startAction()) return;

    try {
      await profileService.removeAvatar();

      await refreshUser();

      toast.success("Profile photo removed");

    } catch (error) {
      toast.error(getErrorMessage(error));

    } finally {
      finishAction();
    }
  };

  const passwordChecks = [
    {
      label: "At least 8 characters",
      valid: newPassword.length >= 8,
    },
    {
      label: "Uppercase and lowercase letters",
      valid:
        /[A-Z]/.test(newPassword) &&
        /[a-z]/.test(newPassword),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(newPassword),
    },
    {
      label: "At least one special character",
      valid: /[^A-Za-z0-9\s]/.test(newPassword),
    },
    {
      label: "Maximum 72 UTF-8 bytes",
      valid:
        new TextEncoder().encode(newPassword)
          .length <= 72,
    },
  ];

  const passwordValid =
    passwordChecks.every((item) => item.valid);

  const savePassword = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!currentPassword || !passwordValid) {
      toast.error("Please enter valid passwords");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (currentPassword === newPassword) {
      toast.error("Choose a different new password");
      return;
    }

    if (!startAction()) return;

    try {
      await profileService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      toast.success(
        "Password changed. Please sign in again."
      );

      onLogout();

    } catch (error) {
      toast.error(getErrorMessage(error));

    } finally {
      finishAction();
    }
  };

  if (!user) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-6"
      onClick={() => {
        if (!busyRef.current) onClose();
      }}
    >
      <motion.section
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-3xl bg-[#141827] border border-white/10 shadow-2xl"
      >
        {/* HEADER */}

        <header className="flex items-center justify-between px-5 sm:px-7 py-5 border-b border-white/5 shrink-0">

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-400">
              ConnectHub Pro
            </p>

            <h2
              id="settings-title"
              className="text-xl font-bold mt-1"
            >
              Account Settings
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              Manage your profile and preferences
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            aria-label="Close settings"
            onClick={onClose}
            className="p-2.5 rounded-xl text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <X size={22} />
          </button>

        </header>

        {/* TABS */}

        <nav
          aria-label="Account settings sections"
          className="grid grid-cols-4 gap-1 p-3 sm:p-4 border-b border-white/5 shrink-0"
        >
          {tabs.map((item) => (
            <button
              type="button"
              key={item.id}
              disabled={busy}
              aria-pressed={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-xs font-medium transition-colors ${
                tab === item.id
                  ? "bg-violet-500/15 text-violet-300 border border-violet-500/20"
                  : "text-slate-500 border border-transparent hover:bg-white/5"
              }`}
            >
              <item.icon size={17} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-7">

          {/* PROFILE TAB */}

          {tab === "profile" && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="relative overflow-hidden rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 p-6 mb-6">

                <div className="absolute -top-16 -right-16 w-44 h-44 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative flex flex-col items-center">

                  <div className="relative">

                    <Avatar
                      name={user.name}
                      avatar={user.avatar}
                      size="xl"
                    />

                    <button
                      type="button"
                      disabled={busy}
                      aria-label="Upload profile photo"
                      onClick={() =>
                        fileInputRef.current?.click()
                      }
                      className="absolute -bottom-1 -right-1 bg-violet-600 border-4 border-[#1b1a30] rounded-full p-2 hover:bg-violet-500"
                    >
                      <Camera size={16} />
                    </button>

                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={uploadPhoto}
                    hidden
                  />

                  <h3 className="text-xl font-bold mt-4">
                    {user.name}
                  </h3>

                  <p className="text-sm text-violet-400 mt-1">
                    @{user.username}
                  </p>

                  <div className="flex flex-wrap justify-center gap-2 mt-4">

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        fileInputRef.current?.click()
                      }
                      className="flex items-center gap-2 rounded-lg bg-violet-500/15 text-violet-300 px-3 py-2 text-xs"
                    >
                      <Camera size={15} />
                      Change photo
                    </button>

                    {user.avatar && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={removePhoto}
                        className="flex items-center gap-2 rounded-lg bg-red-500/10 text-red-400 px-3 py-2 text-xs"
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    )}

                  </div>

                  <p className="text-[10px] text-slate-500 mt-3">
                    JPG, PNG or WebP Â· Maximum 2 MB
                  </p>

                </div>
              </div>

              <form
                onSubmit={saveProfile}
                className="space-y-5"
              >
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-sm font-medium mb-2"
                  >
                    Full name
                  </label>

                  <input
                    id="profile-name"
                    value={name}
                    maxLength={60}
                    disabled={busy}
                    required
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <label
                      htmlFor="profile-bio"
                      className="text-sm font-medium"
                    >
                      About me
                    </label>

                    <span className="text-xs text-slate-500">
                      {bio.length}/250
                    </span>
                  </div>

                  <textarea
                    id="profile-bio"
                    value={bio}
                    maxLength={250}
                    rows={4}
                    disabled={busy}
                    onChange={(event) =>
                      setBio(event.target.value)
                    }
                    placeholder="Tell people a little about yourself..."
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className={buttonClass}
                >
                  {busy
                    ? <LoaderCircle size={18} className="animate-spin" />
                    : <Save size={18} />
                  }

                  Save changes
                </button>
              </form>
            </motion.div>
          )}

          {/* SECURITY TAB */}

          {tab === "security" && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center gap-3 mb-6">

                <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400">
                  <LockKeyhole size={24} />
                </div>

                <div>
                  <h3 className="font-semibold">
                    Change password
                  </h3>

                  <p className="text-xs text-slate-500 mt-1">
                    Keep your account protected
                  </p>
                </div>

              </div>

              <form
                onSubmit={savePassword}
                className="space-y-5"
              >
                <div>
                  <div className="flex justify-between mb-2">

                    <label
                      htmlFor="current-password"
                      className="text-sm font-medium"
                    >
                      Current password
                    </label>

                    <button
                      type="button"
                      aria-label={
                        showPasswords
                          ? "Hide passwords"
                          : "Show passwords"
                      }
                      onClick={() =>
                        setShowPasswords(!showPasswords)
                      }
                      className="text-slate-500 hover:text-violet-400"
                    >
                      {showPasswords
                        ? <EyeOff size={18} />
                        : <Eye size={18} />
                      }
                    </button>

                  </div>

                  <input
                    id="current-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="current-password"
                    value={currentPassword}
                    required
                    disabled={busy}
                    onChange={(event) =>
                      setCurrentPassword(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-password"
                    className="block text-sm font-medium mb-2"
                  >
                    New password
                  </label>

                  <input
                    id="new-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    required
                    disabled={busy}
                    onChange={(event) =>
                      setNewPassword(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div className="rounded-xl border border-white/5 bg-white/[0.025] p-4 space-y-2">

                  {passwordChecks.map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-2 text-xs ${
                        item.valid
                          ? "text-emerald-400"
                          : "text-slate-500"
                      }`}
                    >
                      <CheckCircle2 size={15} />
                      {item.label}
                    </div>
                  ))}

                </div>

                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-sm font-medium mb-2"
                  >
                    Confirm new password
                  </label>

                  <input
                    id="confirm-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    required
                    disabled={busy}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    busy ||
                    !currentPassword ||
                    !passwordValid ||
                    newPassword !== confirmPassword
                  }
                  className={buttonClass}
                >
                  {busy
                    ? <LoaderCircle size={18} className="animate-spin" />
                    : <LockKeyhole size={18} />
                  }

                  Update password
                </button>

              </form>
            </motion.div>
          )}

          {/* NOTIFICATIONS TAB */}

          {tab === "notifications" && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <h3 className="font-semibold">
                Notification preferences
              </h3>

              {[
                {
                  title: "Message sounds",
                  description: "Play a sound for new messages",
                  enabled: soundEnabled,
                  icon: soundEnabled ? Volume2 : VolumeX,
                  toggle: onToggleSound,
                },
                {
                  title: "Desktop notifications",
                  description: "Receive alerts while using other tabs",
                  enabled: desktopEnabled,
                  icon: desktopEnabled ? Bell : BellOff,
                  toggle: onToggleDesktop,
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center gap-3 p-4 rounded-2xl border border-white/5 bg-white/[0.025]"
                >
                  <div className="shrink-0 p-3 rounded-xl bg-violet-500/10 text-violet-400">
                    <item.icon size={20} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium">
                      {item.title}
                    </h4>

                    <p className="text-xs text-slate-500 mt-1">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-label={item.title}
                    aria-checked={item.enabled}
                    onClick={() => void item.toggle()}
                    className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${
                      item.enabled
                        ? "bg-violet-600"
                        : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        item.enabled
                          ? "translate-x-5"
                          : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              ))}

              <p className="text-xs text-slate-500 leading-relaxed p-3">
                Preferences are saved in this browser.
                Desktop alerts require browser permission
                and ConnectHub Pro to remain open.
              </p>

            </motion.div>
          )}

          {/* ACCOUNT TAB */}

          {tab === "account" && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <h3 className="font-semibold">
                Account information
              </h3>

              {[
                {
                  label: "Username",
                  value: `@${user.username}`,
                  icon: AtSign,
                },
                {
                  label: "Email address",
                  value: user.email,
                  icon: Mail,
                },
                {
                  label: "Account role",
                  value: user.role,
                  icon: ShieldCheck,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 p-4 rounded-xl border border-white/5 bg-white/[0.025]"
                >
                  <item.icon
                    size={20}
                    className="text-violet-400 shrink-0"
                  />

                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {item.label}
                    </p>

                    <p className="text-sm mt-1 break-all">
                      {item.value}
                    </p>
                  </div>
                </div>
              ))}

              <div className="rounded-xl bg-violet-500/5 border border-violet-500/10 p-4">

                <div className="flex items-center gap-2 text-violet-300 text-sm font-medium">
                  <ShieldCheck size={18} />
                  Account privacy
                </div>

                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Conversation access is restricted to
                  members. Your profile photo is publicly
                  accessible through its image URL.
                </p>

              </div>

              <button
                type="button"
                disabled={busy}
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/15 text-sm font-semibold"
              >
                <LogOut size={18} />
                Sign out
              </button>

            </motion.div>
          )}

        </div>

        <footer className="shrink-0 border-t border-white/5 px-6 py-3 text-center text-[10px] tracking-widest uppercase text-slate-600">
          Connect. Chat. Collaborate.
        </footer>

      </motion.section>
    </div>
  );
}

