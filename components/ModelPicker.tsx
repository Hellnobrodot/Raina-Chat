import { motion, AnimatePresence } from "motion/react";
import { Zap, Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useRaina } from "@/lib/store";
import { models, available, effortNames } from "@/lib/data";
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

export default function ModelPicker() {
  const r = useRaina(),
    [show, set] = [r.modelSheet, r.setModelSheet] as const,
    levels = available(r.settings),
    max = levels.length - 1,
    [drag, setDrag] = useState<number | null>(null),
    position =
      drag ?? Math.max(0, levels.indexOf(effortNames[r.settings.effort])),
    level = Math.round(position);
  function finish(value: number) {
    setDrag(null);
    r.prefs({ effort: effortNames.indexOf(levels[Math.round(value)]) });
  }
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
                  onClick={() => finish(Math.floor(max / 2))}
                >
                  ↺
                </button>
              </div>
              <div className="p-3 rounded-full shadow-xl bg-[var(--paper)]">
                <div className="relative h-12 rounded-full">
                  <div className="absolute inset-x-[20px] inset-y-0 flex items-center justify-between">
                    {levels.map((l) => (
                      <span
                        key={l}
                        className="size-2 rounded-full bg-neutral-300"
                      />
                    ))}
                  </div>
                  <div
                    aria-hidden
                    className="absolute inset-y-0 left-0 rounded-full bg-[#0466C8]"
                    style={{
                      width:
                        "calc(" +
                        (position * 100) / (max || 1) +
                        "% + " +
                        (48 - (position * 48) / (max || 1)) +
                        "px)",
                      transition:
                        drag === null ? "width 120ms ease-out" : "none",
                    }}
                  >
                    <div className="absolute right-1 top-1 size-10 rounded-full bg-white shadow" />
                  </div>
                  <div className="absolute inset-x-[20px] inset-y-0 flex justify-between items-center">
                    {levels.map((l, i) => (
                      <span
                        key={l}
                        className="size-2 rounded-full"
                        style={{
                          background:
                            i < position - 0.5 ? "#ffffff66" : "transparent",
                        }}
                      />
                    ))}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={max}
                    disabled={!max}
                    step={0.01}
                    value={position}
                    aria-label="Effort"
                    aria-valuetext={levels[level]}
                    onChange={(e) => setDrag(+e.target.value)}
                    onPointerDown={(e) =>
                      e.currentTarget.setPointerCapture(e.pointerId)
                    }
                    onPointerUp={(e) => finish(+e.currentTarget.value)}
                    onPointerCancel={() => setDrag(null)}
                    onKeyDown={(e) => {
                      const next: Record<string, number> = {
                        End: max,
                        Home: 0,
                        ArrowRight: level + 1,
                        ArrowUp: level + 1,
                        ArrowDown: level - 1,
                        ArrowLeft: level - 1,
                        PageUp: level + 1,
                        PageDown: level - 1,
                      };
                      if (Object.hasOwn(next, e.key)) {
                        e.preventDefault();
                        finish(Math.min(max, Math.max(0, next[e.key])));
                      }
                    }}
                    className="effort-range absolute inset-0 size-full opacity-0 cursor-pointer touch-none"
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
