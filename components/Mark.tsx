import { motion } from "motion/react";
export function Mark({
  compact = false,
  thinking = false,
}: {
  compact?: boolean;
  thinking?: boolean;
}) {
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 476 476"
      className={
        thinking
          ? "size-[18px] text-[#9299a3]"
          : compact
            ? "size-9 text-[#0466C8]"
            : "mx-auto w-12 md:w-16 mb-5 text-[#0466C8]"
      }
      fill="currentColor"
      initial={thinking ? { rotate: 0 } : { scale: 0.78, opacity: 0 }}
      animate={thinking ? { rotate: [0, 360] } : { scale: 1, opacity: 1 }}
      transition={
        thinking
          ? { repeat: Infinity, duration: 1.65, ease: "linear" }
          : { type: "spring" }
      }
    >
      <path d="M144 82a72 72 0 1 0-72 72c112 0 112 168 0 168a72 72 0 1 0 72 72c0-112 188-112 188 0a72 72 0 1 0 72-72c-112 0-112-168 0-168a72 72 0 1 0-72-72c0 112-188 112-188 0Z" />
    </motion.svg>
  );
}
export function ArchArt() {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 140 104"
      className="absolute right-0 bottom-0 w-[40%] max-w-40"
      whileHover={{ scale: 1.07, rotate: -4 }}
    >
      <motion.path
        initial={{ y: 40 }}
        animate={{ y: 0 }}
        transition={{ type: "spring" }}
        fill="#fff"
        d="M8 110V59a42 42 0 0 1 84 0v51Z"
      />
      <motion.path
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", delay: 0.15 }}
        fill="#ffb544"
        d="M90 17C121-4 150 27 135 53C118 85 150 89 133 111H61C28 85 54 75 49 52C45 30 63 22 90 17Z"
      />
      <path fill="#0466C8" d="M60 110V83a28 28 0 0 1 56 0v27Z" />
    </motion.svg>
  );
}
