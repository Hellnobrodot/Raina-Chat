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
          className="mt-5 mx-2 flex items-center justify-center rounded-full min-h-14 font-semibold bg-[#1545f5] text-white text-base"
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
  const name = ["Raina 6.3", "OPK 6.3"][r.model] || models[r.model].name;
  const expanded = show || r.model === 1;
  return (
    <div className="max-w-sm mx-auto mb-1">
      <div className="flex items-center justify-center">
        <button
          data-pop
          className="flex items-center gap-2 min-h-11 px-2 font-semibold tracking-tight"
          aria-label={"Select model, " + models[r.model].name}
          onClick={(e) => r.toggle("models", e)}
        >
          <Zap size={19} color="#1545f5" />
          {name}
          <ChevronDown size={15} />
        </button>
        {r.model !== 2 && (
          <button
            className="min-h-11 px-2 font-medium text-[#1545f5]"
            aria-label="Response effort"
            aria-expanded={expanded}
            onClick={() =>
              r.model === 1 ? r.prefs({ effort: (level + 1) % 5 }) : set(!show)
            }
          >
            <motion.span
              key={level}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="block"
            >
              {levels[level]}
            </motion.span>
          </button>
        )}
      </div>
      <AnimatePresence>
        {expanded && r.model !== 2 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 68, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-2"
          >
            <div className="p-2 rounded-full shadow-lg border border-[var(--border)] bg-[var(--paper)]">
              <div className="relative h-11 rounded-full">
                <motion.div
                  initial={false}
                  animate={{
                    width:
                      "calc(" + level * 25 + "% + " + (44 - level * 11) + "px)",
                  }}
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute inset-y-0 rounded-full bg-[#1545f5]"
                >
                  <div className="absolute right-1 top-1 size-9 rounded-full bg-white shadow" />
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
