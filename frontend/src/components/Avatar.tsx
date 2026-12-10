
import { useState } from "react";

interface AvatarProps {
  name: string;
  avatar?: string;
  status?: "online" | "offline" | "away" | "busy";
  size?: "sm" | "md" | "lg" | "xl";
  showStatus?: boolean;
}

const sizes = {
  sm: "w-9 h-9 text-sm",
  md: "w-11 h-11 text-base",
  lg: "w-14 h-14 text-xl",
  xl: "w-24 h-24 text-3xl",
};

const colors = [
  "from-violet-500 to-indigo-600",
  "from-blue-500 to-cyan-600",
  "from-pink-500 to-rose-600",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-amber-600",
];

const statusColors = {
  online: "bg-emerald-400",
  offline: "bg-slate-500",
  away: "bg-amber-400",
  busy: "bg-red-500",
};

export default function Avatar({
  name,
  avatar,
  status = "offline",
  size = "md",
  showStatus = false,
}: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState("");

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase() || "?";

  const hash = Array.from(name).reduce(
    (total, char) => total + char.charCodeAt(0),
    0
  );

  const gradient = colors[hash % colors.length];

  const safeAvatar =
    avatar &&
    /^https:\/\//i.test(avatar) &&
    avatar !== failedUrl;

  return (
    <div className="relative shrink-0">
      <div
        className={`${sizes[size]} bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center font-semibold text-white overflow-hidden`}
      >
        {safeAvatar ? (
          <img
            src={avatar}
            alt={name}
            className="w-full h-full object-cover"
            onError={() => setFailedUrl(avatar || "")}
            referrerPolicy="no-referrer"
          />
        ) : (
          initials
        )}
      </div>

      {showStatus && (
        <span
          title={status}
          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-[3px] border-[#101420] ${statusColors[status]}`}
        />
      )}
    </div>
  );
}
