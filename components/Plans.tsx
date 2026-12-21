import { useState, useLayoutEffect, useRef } from "react";
import { motion } from "motion/react";
import { useRaina } from "@/lib/store";
const plans = [
  [
    "Free",
    0,
    [4, 5, 2, 3],
    ["Personal chat", "File library", "Saved projects", "Voice input"],
  ],
  [
    "Enterprise",
    5000,
    [0, 1, 2, 3],
    [
      "50M monthly tokens",
      "Up to 25 seats",
      "Shared workspace",
      "Code and design",
    ],
  ],
  [
    "Institution",
    10000,
    [3, 2, 5, 0],
    [
      "120M monthly tokens",
      "Up to 75 seats",
      "Audit reports",
      "24/7 monitoring",
    ],
  ],
] as const;
export default function Plans() {
  const [i, set] = useState(1),
    r = useRaina(),
    rail = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = rail.current!;
    el.scrollLeft = el.clientWidth;
  }, []);
  return (
    <div className="w-full min-w-0 mx-auto max-w-lg text-center space-y-4">
      <h1 className="font-serif! font-normal! text-[36px]! tracking-tight">
        Pick your plan
      </h1>
      <div className="flex bg-[var(--soft)] p-1 rounded-full max-w-xs mx-auto">
        {plans.map(([n], j) => (
          <button
            key={n}
            aria-pressed={i === j}
            className={
              "flex-1 text-[13px] h-10 rounded-full " +
              (j === i ? "bg-[var(--paper)] shadow-sm font-semibold" : "")
            }
            onClick={() => {
              const el = rail.current!;
              el.scrollTo({
                left: el.clientWidth * j,
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              });
            }}
          >
            {n}
            {j < 2 ? " Plan" : ""}
          </button>
        ))}
      </div>
      <div
        ref={rail}
        data-swipe=""
        className="flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain [scrollbar-width:none]"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.clientWidth)
            set(
              Math.max(
                0,
                Math.min(2, Math.round(el.scrollLeft / el.clientWidth)),
              ),
            );
        }}
      >
        {plans.map(([name, price, art, features], index) => (
          <section
            key={name}
            aria-hidden={index !== i}
            className="w-full shrink-0 snap-center px-1"
          >
            <div className="relative isolate overflow-hidden rounded-[20px] text-[#18181b] bg-[#f5f5f5] p-4 md:p-6 min-h-40 aspect-[2/1] text-left flex flex-col justify-between">
              <img
                className="absolute inset-0 -z-10 w-full h-full object-cover object-right [mask-image:linear-gradient(to_right,transparent_30%,black_60%)]"
                src={"/scenes/banner" + index + ".svg"}
                alt=""
              />
              <div>
                <h2 className="text-lg md:text-2xl font-medium tracking-tight">
                  {"Raina " + name}
                </h2>
                <div className="text-xl font-semibold leading-tight">
                  GH₵{price.toLocaleString("en-US")}
                  <span className="font-normal text-[#63636a]">/month</span>
                </div>
              </div>
              <ul className="text-xs text-[#48484f] space-y-1">
                {features.slice(0, 2).map((f) => (
                  <li key={f}>
                    <span aria-hidden="true" className="mr-1">
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {features.map((f, j) => (
                <motion.div
                  key={f}
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: j * 0.05 }}
                  className="relative isolate overflow-hidden rounded-[19px] bg-[#f5f5f5] text-[#343439] aspect-[1.17] min-h-28 flex justify-center items-end text-[13px] md:text-base leading-tight pb-3 md:pb-5 px-2"
                >
                  <img
                    alt=""
                    className="absolute inset-0 -z-10 w-full h-[85%] object-cover [mask-image:linear-gradient(black_46%,transparent_95%)]"
                    src={"/scenes/texture" + art[j] + ".svg"}
                  />
                  {f}
                </motion.div>
              ))}
            </div>
          </section>
        ))}{" "}
      </div>
      <small>
        Proposed monthly plans in Ghana cedis. Billing is not active.
      </small>
      <button
        className="primary w-full"
        onClick={() => r.show("Usage and limits")}
      >
        Usage and limits
      </button>
    </div>
  );
}
