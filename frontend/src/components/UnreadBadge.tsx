import { motion } from "motion/react";

interface Props {
  count: number;
  size?: "sm" | "md" | "lg";
}

export default function UnreadBadge({
  count,
  size = "md",
}: Props) {
  if (count <= 0) return null;

  const sizes = {
    sm: "min-w-4 h-4 text-[9px] px-1",
    md: "min-w-6 h-6 text-[11px] px-1.5",
    lg: "min-w-7 h-7 text-xs px-2",
  };

  return (
    <motion.span
      key={count}
      initial={{
        scale: 0.75,
        opacity: 0,
      }}
      animate={{
        scale: 1,
        opacity: 1,
      }}
      transition={{
        type: "spring",
        stiffness: 350,
        damping: 22,
      }}
      aria-label={`${count} unread messages`}
      className={`
        inline-flex
        items-center
        justify-center
        shrink-0
        rounded-full
        font-bold
        text-white
        bg-gradient-to-br
        from-violet-500
        to-indigo-600
        shadow-lg
        shadow-violet-500/20
        ${sizes[size]}
      `}
    >
      {count > 99 ? "99+" : count}
    </motion.span>
  );
}
