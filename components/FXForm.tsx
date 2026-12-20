import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRaina } from "@/lib/store";
import { request } from "@/lib/worlds/api";
import { useCaution } from "./Glass";
import { CaretDownIcon } from "@phosphor-icons/react/CaretDown";
export const markets = ["EURUSD", "XAUUSD", "GBPUSD", "AUDUSD", "USDJPY"];
const windows = ["5 min", "15 min", "30 min", "60 min"];

export function Pick({
  label,
  value,
  items,
  select,
}: {
  label: string;
  value: string;
  items: string[];
  select: (s: string) => void;
}) {
  const [open, toggle] = useState(false);
  return (
    <div
      className="pick"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
      }}
    >
      <button aria-expanded={open} onClick={() => toggle(!open)}>
        {label}
        <b>{value}</b>
        <CaretDownIcon weight="fill" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -9, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -7 }}
            transition={{ duration: 0.16 }}
          >
            {items.map((n) => (
              <button
                key={n}
                aria-pressed={value === n}
                onClick={() => {
                  select(n);
                  toggle(false);
                }}
              >
                {n}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Watch({ url, connected }: { url: string; connected: boolean }) {
  const { settings, watchPlan } = useRaina(),
    { ask, sheet } = useCaution();
  const [pair, set] = useState(watchPlan.pair),
    [duration, time] = useState(watchPlan.duration),
    [end, until] = useState(0),
    [seconds, left] = useState(0),
    [samples, record] = useState<number[]>([]),
    [message, say] = useState(""),
    [ai, enable] = useState(false);
  const endpoint = settings.network && settings.endpoint;
  useEffect(() => {
    if (!end) return;
    if (!connected) {
      until(0);
      say("Disconnected. Monitoring ended.");
      return;
    }
    const abort = new AbortController();
    let busy = false,
      lastReview = 0;
    async function poll() {
      const remaining = Math.ceil((end - Date.now()) / 1000);
      if (remaining <= 0) {
        until(0);
        say("Session complete.");
        return;
      }
      left(remaining);
      if (busy || document.hidden) return;
      busy = true;
      try {
        const { quote } = await request(url, "quote", { pair });
        if (abort.signal.aborted || Date.now() > end) return;
        if (!quote || !Number.isFinite(quote) || quote < 0) throw Error();
        record((old) => [...old, quote]);
        if (ai && endpoint && Date.now() - lastReview >= 60000) {
          lastReview = Date.now();
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "omit",
            redirect: "error",
            signal: AbortSignal.any([abort.signal, AbortSignal.timeout(12000)]),
            body: JSON.stringify({
              model: "FXI",
              messages: [
                {
                  role: "user",
                  content:
                    "Explain these observed " +
                    pair +
                    " quotes in one sentence. No forecasts or orders. " +
                    JSON.stringify([...samplesRef, quote].slice(-6)),
                },
              ],
            }),
          });
          const data = await res.json();
          if (!abort.signal.aborted)
            say(
              typeof data.text === "string"
                ? data.text
                : "AI review unavailable",
            );
        } else if (!ai) say("Receiving quotes");
        samplesRef.push(quote);
      } catch {
        if (!abort.signal.aborted) say("Update unavailable. Retrying…");
      } finally {
        busy = false;
      }
    }
    const samplesRef: number[] = [];
    poll();
    const timer = setInterval(poll, 15000),
      clock = setInterval(() => {
        left(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
        if (Date.now() >= end) {
          until(0);
          say("Session complete.");
        }
      }, 1000);
    return () => {
      abort.abort();
      clearInterval(timer);
      clearInterval(clock);
    };
  }, [end, connected, url, pair, ai, endpoint]);
  const lo = Math.min(...samples),
    hi = Math.max(...samples);
  return (
    <section className="glass watch">
      {sheet}
      <b>Read-only session</b>
      <small>
        Checks quotes every 15 seconds while this screen is visible. Leaving
        ends the session.
      </small>
      {!end ? (
        <>
          <Pick
            label="Market"
            value={pair}
            items={markets}
            select={(v) => {
              set(v);
              record([]);
              say("");
            }}
          />
          <Pick
            label="Duration"
            value={duration}
            items={windows}
            select={time}
          />
          <button
            role="switch"
            aria-checked={ai}
            disabled={!endpoint}
            className="world-switch"
            onClick={() => enable(!ai)}
          >
            AI summaries
            <span />
          </button>
          {!endpoint && (
            <small>Connect an assistant in Settings for AI summaries.</small>
          )}
          <button
            className="approve"
            disabled={!connected}
            onClick={async () => {
              if (
                await ask(
                  "Monitor " + pair + " for " + duration + "?",
                  (ai
                    ? "Up to six recent quotes will be sent to your configured assistant each minute. "
                    : "Quotes stay on this device. ") +
                    "No trades will be placed.",
                  "Start monitoring",
                )
              ) {
                record([]);
                say("Waiting for a quote…");
                until(Date.now() + parseInt(duration) * 60000);
              }
            }}
          >
            Start session
          </button>
          {!connected && <small>Connect MT5 in FXI to start.</small>}
        </>
      ) : (
        <button
          className="approve"
          onClick={() => {
            until(0);
            say("Session ended.");
          }}
        >
          End session · {seconds}s
        </button>
      )}
      {samples.length > 0 && (
        <>
          <strong className="text-2xl">
            {pair} · {samples.at(-1)}
          </strong>
          <svg viewBox="0 0 300 90" aria-label="Observed quotes">
            <polyline
              stroke="#0466c8"
              strokeWidth="2"
              fill="none"
              points={samples
                .map((v, i) =>
                  [
                    4 + (i * 292) / (samples.length - 1 || 1),
                    hi === lo ? 45 : 84 - ((v - lo) * 78) / (hi - lo),
                  ].join(","),
                )
                .join(" ")}
            />
          </svg>
          <small>
            {samples.length} quotes · Low {lo} · High {hi}
          </small>
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
