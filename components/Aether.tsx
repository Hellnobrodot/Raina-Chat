import { useState, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { useSaved } from "@/lib/worlds/local";
import { useRaina } from "@/lib/store";
import { request, Snapshot, Trade } from "@/lib/worlds/api";
import * as fx from "@/lib/worlds/fxi";
import * as car from "@/lib/worlds/car";
import * as house from "@/lib/worlds/house";
import { Forex, Journal } from "./Forex";
const worlds = ["FXI", "Car", "House", "Journal"],
  pictures = ["chart-increasing", "automobile", "house", "notebook"];
export default function Aether() {
  const [i, set] = useState(-1),
    r = useRaina(),
    reduce = useReducedMotion();
  const skip = useRef(false);
  const [history, save] = useSaved<Trade[]>("journal", []);
  return (
    <div
      className="world flex-1 overflow-y-auto touch-pan-y relative isolate"
      key={i}
    >
      <motion.div
        aria-hidden
        className="absolute top-12 left-[15%] w-2/3 aspect-square rounded-full bg-[#0466C8] opacity-[.13] blur-3xl -z-10"
        animate={reduce ? {} : { y: [0, 100, 0], scale: [1, 0.78, 1] }}
        transition={{ duration: 9, repeat: Infinity }}
      />
      <motion.div
        className="mx-auto max-w-2xl px-4 pb-10"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        onPointerDownCapture={(e) => {
          skip.current = !!(e.target as Element).closest(
            "input,textarea,[data-swipe]",
          );
        }}
        onPanEnd={(e, p) => {
          if (skip.current) return;
          if ((e.target as Element)?.closest?.("input,textarea,[data-swipe]"))
            return;
          if (Math.abs(p.offset.x) > 85 && Math.abs(p.offset.y) < 45)
            set(Math.max(-1, Math.min(3, i - Math.sign(p.offset.x))));
        }}
      >
        {i < 0 ? (
          <>
            <div className="py-6 text-center">
              <div className="text-[#0466C8] font-semibold tracking-[.28em] text-xs">
                AETHER
              </div>
              <h1 className="text-3xl! tracking-tight mt-3">
                Hi, {r.settings.nickname.split(" ")[0] || "there"}
              </h1>
              <p className="opacity-65 mt-2">Where should we begin?</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {worlds.map((n, j) => (
                <motion.button
                  key={n}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: j * 0.055, type: "spring" }}
                  onClick={() => set(j)}
                  className="glass text-left overflow-hidden"
                  style={{
                    borderRadius: [
                      "24px 50px 24px 24px",
                      "54px 24px 24px 24px",
                      "24px 24px 48px 24px",
                      "24px 24px 24px 52px",
                    ][j],
                    boxShadow:
                      "0 10px 30px " +
                      ["#0466C81c", "#ff863318", "#00a67818", "#99663214"][j],
                  }}
                >
                  <motion.img
                    alt=""
                    className="mx-auto w-[76%] max-w-36 drop-shadow-lg my-3"
                    src={"/art/" + pictures[j] + ".svg"}
                    animate={reduce ? {} : { y: [0, -5, 0] }}
                    transition={{ duration: 4 + j, repeat: Infinity }}
                  />
                  <b>{n}</b>
                  <small>
                    {
                      [
                        "Forex intelligence",
                        "Vehicle & trips",
                        "Smart home",
                        "Trades & insights",
                      ][j]
                    }
                  </small>
                </motion.button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-4 py-3">
              <button aria-label="All worlds" onClick={() => set(-1)}>
                <ArrowLeft />
              </button>
              <h2>{worlds[i]}</h2>
            </div>
            {i === 3 ? (
              <Journal trades={history} save={save} />
            ) : (
              <Device key={i} i={i} history={history} save={save} />
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
function Device({
  i,
  history,
  save,
}: {
  i: number;
  history: Trade[];
  save: (t: Trade[]) => void;
}) {
  const [cfg, update] = useSaved<Record<string, string>>(worlds[i], {}),
    [url, link] = useSaved(worlds[i] + "url", ""),
    [state, status] = useState<Snapshot>(),
    [msg, say] = useState(""),
    [ping, latency] = useState(0),
    [pass, pw] = useState("");
  const generation = useRef(0);
  async function refresh(first = false) {
    const g = ++generation.current,
      start = performance.now();
    try {
      const value = await (first
        ? [fx, car, house][i].connect(cfg.url, { ...cfg, password: pass })
        : request(url, "status"));
      if (g !== generation.current) return;
      if (!["Connected", "VPS Offline", "Disconnected"].includes(value.status))
        throw Error("Invalid gateway response");
      if (first) {
        link(cfg.url);
        pw("");
      }
      status(value);
      latency(Math.round(performance.now() - start));
      say("");
    } catch (e) {
      if (g === generation.current) {
        status(undefined);
        say(String(e));
      }
    }
  }
  useEffect(() => {
    if (!url) return;
    refresh();
    const id = setInterval(() => refresh(), 15000);
    return () => {
      generation.current++;
      clearInterval(id);
    };
  }, [url]);
  useEffect(() => {
    if (i === 0 && Array.isArray(state?.trades)) {
      const added = state.trades.filter(
        (t) =>
          t.id &&
          Number.isFinite(t.pnl) &&
          Number.isFinite(t.time) &&
          !history.some((h) => h.id === t.id),
      );
      if (added.length) save([...added, ...history]);
    }
  }, [state]);
  const live = state?.status === "Connected" ? state : undefined;
  return (
    <>
      {!i && (
        <Forex
          url={url}
          live={live}
          history={history}
          save={save}
          refresh={() => refresh()}
        />
      )}
      <motion.div
        className="glass"
        onPanEnd={(_, p) => {
          if (url && p.offset.y > 75) refresh();
        }}
      >
        <div className="flex justify-between items-center">
          <b>
            <span style={{ color: live ? "green" : "red" }}>● </span>
            {state?.status || "Disconnected"} {live && ping + " ms"}
          </b>
          {url && (
            <button aria-label="Refresh" onClick={() => refresh()}>
              <RefreshCw />
            </button>
          )}
        </div>
        {!live && <p>Connect to see live data</p>}
        {url ? (
          <button
            onClick={async () => {
              const old = url;
              generation.current++;
              link("");
              status(undefined);
              try {
                await request(old, "disconnect");
              } catch {
                say("Disconnected locally. Check your remote session.");
              }
            }}
          >
            Disconnect
          </button>
        ) : (
          <details>
            <summary>Connect {["MT5", "tracker", "home"][i]}</summary>
            {[
              "url",
              ...[
                ["Broker", "Login", "Server"],
                ["Device ID", "SIM number"],
                ["Gate ID", "Lights ID", "Plug ID", "Camera ID"],
              ][i],
            ].map((k) => (
              <label key={k}>
                {k === "url" ? "Trusted HTTPS gateway" : k}
                <input
                  value={cfg[k] || ""}
                  onChange={(e) => update({ ...cfg, [k]: e.target.value })}
                />
              </label>
            ))}
            {!i && (
              <label>
                MT5 password
                <input
                  type="password"
                  autoComplete="off"
                  value={pass}
                  onChange={(e) => pw(e.target.value)}
                />
              </label>
            )}
            <button className="primary" onClick={() => refresh(true)}>
              Connect and test
            </button>
          </details>
        )}
        {msg && <p role="alert">{msg}</p>}
      </motion.div>
      {!!i && (
        <Remote car={i === 1} live={live} url={url} refresh={() => refresh()} />
      )}
    </>
  );
}
function Remote({
  car,
  live,
  url,
  refresh,
}: {
  car: boolean;
  live?: Snapshot;
  url: string;
  refresh: () => void;
}) {
  const [spoken, speak] = useState("");
  const [message, set] = useState(""),
    [demo, toggle] = useSaved(car ? "demoCar" : "demoHome", false),
    [sim, patch] = useSaved<Record<string, boolean>>(
      car ? "carState" : "homeState",
      {},
    ),
    [driving, drive] = useState(false),
    [audio, music] = useState("");
  const [rules, change] = useSaved<Record<string, string>>(
    car ? "alerts" : "automation",
    {},
  );
  async function action(command: string) {
    if (!live && demo) {
      const opposite = [
        "Lock",
        "Unlock",
        "Start engine",
        "Stop engine",
        "Open gate",
        "Close gate",
        "Lights on",
        "Lights off",
        "Plug on",
        "Plug off",
      ];
      const j = opposite.indexOf(command);
      if (j < 0) set("Simulated honk");
      else patch({ ...sim, [command]: true, [opposite[j ^ 1]]: false });
      return;
    }
    if (
      !live ||
      !confirm(
        "Send " + command + " to your " + (car ? "vehicle" : "home") + "?",
      )
    )
      return;
    try {
      const result = await request(url, "command", {
        command,
        rules,
        id: crypto.randomUUID(),
      });
      if (result.ok !== true) throw Error("Unconfirmed");
      set("Command acknowledged");
      refresh();
    } catch {
      set("Command unconfirmed. Check the device.");
    }
  }
  const [tripCache, cache] = useSaved<Snapshot["trips"]>("trips", []);
  useEffect(() => {
    if (car && live?.trips) cache(live.trips);
  }, [live]);
  function listen() {
    type Speech = {
      start: () => void;
      onresult: (e: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void;
      onerror: () => void;
    };
    const w = window as Window & {
      SpeechRecognition?: new () => Speech;
      webkitSpeechRecognition?: new () => Speech;
    };
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) return set("Speech recognition unavailable");
    const mic = new Recognition();
    mic.onerror = () => set("Microphone unavailable");
    mic.onresult = (e) => {
      const cmd = e.results[0][0].transcript.toLowerCase();
      if (cmd.includes("call mama")) action("Call Mama");
      else if (cmd.includes("navigate home")) action("Navigate home");
      else set("Try Call Mama or Navigate home");
    };
    mic.start();
  }
  const lat = live?.lat,
    lng = live?.lng;
  return (
    <>
      <div className="glass">
        {!live && (
          <label>
            <input
              type="checkbox"
              checked={demo}
              onChange={() => toggle(!demo)}
            />{" "}
            Local simulation
          </label>
        )}
        {car && live && (
          <>
            <p>
              {live.speed ?? "—"} km/h · Fuel {live.fuel ?? "—"}% · Engine{" "}
              {live.engine == null ? "—" : live.engine ? "On" : "Off"}
            </p>
            {lat != null && lng != null && (
              <iframe
                title="Vehicle location"
                className="rounded-2xl w-full h-52"
                src={
                  "https://www.openstreetmap.org/export/embed.html?bbox=" +
                  [lng - 0.01, lat - 0.01, lng + 0.01, lat + 0.01].join(",") +
                  "&marker=" +
                  lat +
                  "," +
                  lng
                }
              />
            )}
            Last parked · {live.parked || "—"}
          </>
        )}
        {!car && live && (
          <>
            {(["gate", "lights", "plug"] as const).map((k) => (
              <p key={k}>
                {k} ·{" "}
                {live[k] == null
                  ? "—"
                  : live[k]
                    ? k === "gate"
                      ? "Open"
                      : "On"
                    : k === "gate"
                      ? "Closed"
                      : "Off"}
              </p>
            ))}
            {live.camera?.startsWith("https://") && (
              <img alt="CCTV snapshot" src={live.camera} />
            )}
          </>
        )}
        <div className="grid grid-cols-2 gap-2">
          {(car
            ? ["Lock", "Unlock", "Start engine", "Stop engine", "Honk"]
            : [
                "Open gate",
                "Close gate",
                "Lights on",
                "Lights off",
                "Plug on",
                "Plug off",
              ]
          ).map((n) => (
            <motion.button
              whileTap={{ scale: 0.94 }}
              className="pill"
              disabled={!live && !demo}
              key={n}
              onClick={() => action(n)}
            >
              {n}
              {demo && !live && sim[n] ? " ✓" : ""}
            </motion.button>
          ))}
        </div>
        {message}
      </div>
      <div className="glass">
        <b>
          {car
            ? "Movement after 23:00 & exit alerts"
            : "Night gate alert & 500 m arrival"}
        </b>
        {(car
          ? ["City", "Call number"]
          : ["Home latitude", "Home longitude"]
        ).map((k) => (
          <label key={k}>
            {k}
            <input
              value={rules[k] || ""}
              onChange={(e) => change({ ...rules, [k]: e.target.value })}
            />
          </label>
        ))}
        <p>Requires gateway location monitoring and alert delivery.</p>
        <button
          disabled={!live}
          onClick={() =>
            action(
              car
                ? "Enable night movement calls and city exit push"
                : "Enable night gate alerts and arrival lights and gate",
            )
          }
        >
          Enable automation
        </button>
        <button disabled={!live} onClick={() => action("Disable automation")}>
          Disable
        </button>
      </div>
      {car && (
        <div className="glass">
          <b>Trip history</b>
          {!live && !!tripCache?.length && <small>Last synced trips</small>}
          {(live?.trips || tripCache)?.map((t, j) => (
            <p key={j}>
              {t.time} · {t.distance} km
            </p>
          ))}
          <button className="primary" onClick={() => drive(!driving)}>
            Driving mode
          </button>
          {driving && (
            <div className="grid gap-4 text-xl">
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) music(URL.createObjectURL(f));
                }}
              />
              <audio className="w-full" controls src={audio || undefined} />
              <textarea
                placeholder="Paste a WhatsApp message"
                aria-label="Message to read"
                onChange={(e) => speak(e.target.value)}
              />
              <button
                onClick={() =>
                  speechSynthesis.speak(new SpeechSynthesisUtterance(spoken))
                }
              >
                Read aloud
              </button>
              <button disabled={!live} onClick={listen}>
                Voice command
              </button>
              {["Call Mama", "Navigate home"].map((n) => (
                <button key={n} disabled={!live} onClick={() => action(n)}>
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
