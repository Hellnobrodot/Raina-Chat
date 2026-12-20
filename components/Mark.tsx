import { motion } from "motion/react";
export function Mark() {
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 100 130"
      className="mx-auto w-12 md:w-16 mb-5 fill-[#0466C8]"
      whileHover={{ rotate: 7 }}
      whileTap={{ scale: 0.88 }}
    >
      {[
        "M4 70V25Q4 1 28 1H51V46Q51 70 27 70Z",
        "M54 49V28a21 21 0 1 1 21 21Z",
        "M45 73V94a21 21 0 1 1-21-21Z",
        "M48 129V76Q48 52 72 52H97V105Q97 129 73 129Z",
      ].map((d, i) => (
        <motion.path
          key={d}
          d={d}
          initial={{ scale: 0.65, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", delay: i * 0.055 }}
        />
      ))}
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
