import { useRaina } from "@/lib/store";
import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { motion } from "motion/react";
export default function Temporary() {
  const r = useRaina(),
    dialog = useRef<HTMLDialogElement>(null),
    [choice, set] = useState(true);
  return (
    <div className="m-auto text-center p-4">
      <h1 className="text-base! font-semibold!">Temporary chat</h1>
      <p className="text-[var(--sub)] mt-1 text-sm">
        This chat won’t appear in history.
      </p>
      <button
        className="inline-flex items-center gap-2 mt-4 h-11 text-sm"
        onClick={() => {
          set(r.personal);
          dialog.current?.showModal();
          r.setTempSheet(true);
        }}
      >
        {r.personal ? "Personalized" : "Unpersonalized"}
        <ChevronDown size={18} />
      </button>
      <dialog
        onClose={() => r.setTempSheet(false)}
        ref={dialog}
        aria-label="Temporary chat settings"
        className="temp-sheet"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <motion.div
          className="p-5 text-left"
          initial={{ y: 50 }}
          animate={{ y: 0 }}
        >
          <h2 className="text-center text-xl font-semibold mb-5">
            Temporary chat settings
          </h2>
          {[true, false].map((value) => (
            <label key={String(value)} className="flex gap-4 items-center py-4">
              <input
                type="radio"
                name="personalization"
                className="size-5 shrink-0 accent-current"
                checked={choice === value}
                onChange={() => set(value)}
              />
              <span>
                {value ? "Personalized" : "Unpersonalized"}
                <span className="block mt-1 text-sm text-[var(--sub)]">
                  This chat {value ? "can reference" : "will ignore"} memory,
                  plugins, and custom instructions.
                </span>
              </span>
            </label>
          ))}
          <button
            className="mt-4 w-full rounded-full h-13 font-semibold bg-[var(--ink)] text-[var(--paper)]"
            onClick={() => {
              r.setPersonal(choice);
              dialog.current?.close();
            }}
          >
            Done
          </button>
        </motion.div>
      </dialog>
    </div>
  );
}
