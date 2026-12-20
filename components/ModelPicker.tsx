import { motion, AnimatePresence } from "motion/react";
import { Zap, Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useRaina } from "@/lib/store";
import { models } from "@/lib/data";
import { Popup } from "./UI";
export function ModelRows({ mobile = false }: { mobile?: boolean }) {
  const r = useRaina(),
    [choice, setChoice] = useState(r.model);
  return (
    <>
      <h2 className="text-center p-3 md:text-left md:text-[13px] md:font-medium md:text-[var(--sub)]">
        Select model
      </h2>
      <div className="flex-1 overflow-y-auto">
        {models.map(({ name }, i) => (
          <button
            key={name}
            aria-pressed={i === choice}
            onClick={() => {
              setChoice(i);
              if (!mobile) r.selectModel(i);
            }}
            className="flex w-full items-center justify-between rounded-xl px-3 min-h-14 md:min-h-11 text-[17px] md:text-sm text-left hover:bg-[var(--soft)]"
          >
            {i === 0 ? "Raina 6.3" : i === 1 ? "OPK Developer" : name}
            {choice === i && <Check size={19} />}
          </button>
        ))}
      </div>
      {mobile && (
        <button
          className="mt-5 mx-2 flex items-center justify-center rounded-full min-h-14 font-semibold bg-[#0466C8] text-white text-base"
          onClick={() => r.selectModel(choice)}
        >
          Done
        </button>
      )}
    </>
  );
}
const levels = ["Instant", "Light", "Medium", "High", "Ultra"];
export default function ModelPicker() {
  const r = useRaina(),
    [show, set] = useState(false),
    level = r.settings.effort;
  const name = ["6.3 Raina", "6.3 OPK"][r.model] || models[r.model].name;
  return (
    <div className="min-w-0 text-sm">
      <button
        aria-label={"Select model, " + models[r.model].name}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => set(true)}
        className="flex items-center gap-1 h-11 min-w-0 max-w-full px-1"
      >
        <b className="truncate font-semibold">{name}</b>
        {r.model !== 2 && (
          <span className="text-[var(--sub)]">{levels[level]}</span>
        )}
      </button>
      <AnimatePresence>
        {show && (
          <motion.div
            role="dialog"
            aria-label="Model controls"
            className="fixed inset-0 z-40 flex flex-col justify-end items-center bg-[color-mix(in_srgb,var(--paper)_42%,transparent)] backdrop-blur-md p-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => set(false)}
            onKeyDown={(e) => {
              if (e.key === "Escape") set(false);
            }}
          >
            <motion.div
              initial={{ y: 55 }}
              animate={{ y: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 330 }}
              className="w-full max-w-sm"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                if (e.target instanceof HTMLButtonElement) e.preventDefault();
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <Zap />
                <button
                  aria-label="Choose model"
                  data-pop
                  className="flex items-center min-h-11 gap-2 text-xl font-bold"
                  onClick={(e) => {
                    set(false);
                    r.toggle("models", e);
                  }}
                >
                  {name}{" "}
                  <span className="font-normal text-[var(--sub)]">
                    {levels[level]}
                  </span>
                  <ChevronDown />
                </button>
                <button
                  aria-label="Reset effort"
                  className="text-xl p-3"
                  onClick={() => r.prefs({ effort: 2 })}
                >
                  ↺
                </button>
              </div>
              <div className="p-3 rounded-full shadow-xl bg-[var(--paper)]">
                <div className="relative h-12 rounded-full">
                  <motion.div
                    initial={false}
                    animate={{
                      width:
                        "calc(" +
                        level * 25 +
                        "% + " +
                        (44 - level * 11) +
                        "px)",
                    }}
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-y-0 rounded-full bg-[#0466C8]"
                  >
                    <div className="absolute right-1 top-1 size-10 rounded-full bg-white shadow" />
                  </motion.div>
                  <div className="absolute inset-x-[18px] inset-y-0 flex items-center justify-between">
                    {levels.map((l, i) => (
                      <span
                        key={l}
                        className={
                          "size-2 rounded-full " +
                          (i < level
                            ? "bg-white/45"
                            : i === level
                              ? "opacity-0"
                              : "bg-neutral-300")
                        }
                      />
                    ))}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={1}
                    value={level}
                    aria-label="Effort"
                    aria-valuetext={levels[level]}
                    onChange={(e) => r.prefs({ effort: +e.target.value })}
                    className="absolute inset-0 size-full opacity-0 cursor-pointer touch-none"
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {r.pop?.name === "models" && (
        <Popup width={280} up>
          <ModelRows mobile={innerWidth < 768} />
        </Popup>
      )}
    </div>
  );
}
