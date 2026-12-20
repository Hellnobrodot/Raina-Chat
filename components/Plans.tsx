import { useState } from "react";
import { motion } from "motion/react";
import { useRaina } from "@/lib/store";
const plans = [
  [
    "Free",
    0,
    "mobile-phone",
    ["Local chat", "File library", "Saved projects", "Voice input"],
  ],
  [
    "Pro",
    20,
    "rocket",
    ["Advanced models", "Image studio", "Deep research", "Bot integrations"],
  ],
  [
    "Enterprise",
    99,
    "satellite",
    [
      "Team workspace",
      "Access controls",
      "Shared cloud",
      "Custom integrations",
    ],
  ],
] as const;
export default function Plans() {
  const [i, set] = useState(1),
    r = useRaina(),
    [name, price, art, features] = plans[i];
  return (
    <div className="text-center space-y-4 touch-pan-y">
      <h1 className="text-3xl! tracking-tight">Pick your plan</h1>
      <div className="flex bg-[var(--soft)] p-1 rounded-full">
        {plans.map(([n], j) => (
          <button
            key={n}
            className={
              "flex-1 text-sm h-11 rounded-full " +
              (j === i ? "bg-[var(--paper)] shadow-sm font-semibold" : "")
            }
            onClick={() => set(j)}
          >
            {n}
          </button>
        ))}
      </div>
      <motion.div
        key={name}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        onPanEnd={(_, p) => {
          if (Math.abs(p.offset.x) > 45)
            set(Math.min(2, Math.max(0, i - Math.sign(p.offset.x))));
        }}
      >
        <div className="bg-[#0466C8] text-white p-5 rounded-3xl flex items-center justify-between text-left">
          <div>
            <b className="text-lg">Raina {name}</b>
            <div className="text-2xl font-semibold">
              {"$" + price}
              <span className="text-sm font-normal"> / month</span>
            </div>
          </div>
          <img
            className="w-2/5 max-w-36 drop-shadow-xl"
            src={"/art/" + art + ".svg"}
            alt=""
          />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          {features.map((f, j) => (
            <motion.div
              key={f}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: j * 0.05 }}
              className="rounded-[21px] bg-[var(--soft)] py-4 text-sm"
            >
              <img
                className="size-16 mb-2 mx-auto drop-shadow-md"
                alt=""
                src={
                  "/art/" +
                  [
                    "light-bulb",
                    "books",
                    "briefcase",
                    "studio-microphone",
                    "telescope",
                    "artist-palette",
                    "globe-showing-europe-africa",
                    "gear",
                    "house",
                    "locked",
                    "cloud",
                    "key",
                  ][i * 4 + j] +
                  ".svg"
                }
              />
              {f}
            </motion.div>
          ))}
        </div>
      </motion.div>
      <small>Proposed plans and USD prices. Billing is unavailable.</small>
      <button
        className="primary w-full"
        onClick={() => r.show("Usage and limits")}
      >
        Usage and limits
      </button>
    </div>
  );
}
