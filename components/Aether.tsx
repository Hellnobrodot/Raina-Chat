import { Tile, Activity, Switch, Turntable } from "./WorldUI";
import {
  Settings2,
  Route,
  MapPin,
  Lock,
  Power,
  Volume2,
  Lightbulb,
  Plug,
  DoorOpen,
  ChartColumn,
  Camera,
  Bell,
  Gauge,
  Fuel,
  FlaskConical,
} from "lucide-react";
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
const worlds = ["FXI", "Car", "House", "Journal"];
export default function Aether() {
  const r = useRaina(),
    i = r.worldIndex,
    set = r.setWorldIndex,
    reduce = useReducedMotion();
  const page = r.worldPage;
  useEffect(() => {
    document.querySelector(".world")?.scrollTo(0, 0);
  }, [page]);
  const skip = useRef(false);
  const [history, save] = useSaved<Trade[]>("journal", []);
  return (
    <div
      className="world flex-1 overflow-y-auto touch-pan-y relative isolate"
      data-world-detail={i >= 0 ? "yes" : undefined}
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
        initial={i < 0 ? false : { x: 32 }}
        animate={{ x: 0 }}
        onPointerDownCapture={(e) => {
          skip.current = !!(e.target as Element).closest(
            "input,textarea,[data-swipe]",
          );
        }}
        onPanEnd={(e, p) => {
          if (i < 0 || skip.current) return;
          if ((e.target as Element)?.closest?.("input,textarea,[data-swipe]"))
            return;
          if (page || (p.offset.x > 0 && p.point.x - p.offset.x < 48)) {
            if (p.offset.x > 75 && Math.abs(p.offset.y) < 45) r.backScreen();
            return;
          }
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
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: j * 0.055, type: "spring" }}
                  onClick={() => set(j)}
                  className="relative isolate overflow-hidden rounded-[20px] aspect-[1.32] min-h-28 flex flex-col items-start justify-end text-white text-left p-3! shadow-sm"
                >
                  <img
                    className="absolute inset-0 -z-20 size-full object-cover"
                    alt=""
                    src={"/scenes/world" + j + ".webp"}
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/25 to-transparent"
                  />
                  <b>{n}</b>
                  <small className="text-white! font-normal text-xs">
                    {
                      [
                        "Forex intelligence",
                        "Vehicle & trips",
                        "Smart home",
                        "Notes & insights",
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
              <button
                className="round"
                aria-label={page ? "Back" : "All worlds"}
                onClick={r.backScreen}
              >
                <ArrowLeft />
              </button>
              <h2 className="flex-1">{page || worlds[i]}</h2>
              {!page && i !== 3 && (
                <button
                  className="round"
                  aria-label="Gateway settings"
                  onClick={() => r.setWorldPage("Connection")}
                >
                  <Settings2 size={20} />
                </button>
              )}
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
  const { worldPage: page, setWorldPage: go } = useRaina();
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
      {!page && (
        <button className="connection" onClick={() => go("Connection")}>
          <span className={live ? "connected" : ""} />
          {state?.status || "Disconnected"} ·{" "}
          {live
            ? "Manage connection"
            : "Connect " + ["MT5", "tracker", "home"][i]}
        </button>
      )}
      {!i && (
        <Forex
          url={url}
          live={live}
          history={history}
          save={save}
          refresh={() => refresh()}
        />
      )}
      {page === "Connection" && (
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
            <div>
              <b>Connect {["MT5", "tracker", "home"][i]}</b>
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
            </div>
          )}
          {msg && <p role="alert">{msg}</p>}
        </motion.div>
      )}
      {!!i && (
        <Remote
          key={url}
          car={i === 1}
          live={live}
          url={url}
          refresh={() => refresh()}
        />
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
  const { worldPage: page, setWorldPage: go } = useRaina();
  const [pending, wait] = useState(false);
  const [samples, record] = useSaved<number[]>("gateDemo", []);
  const [events, log] = useSaved<number[]>("gate:" + url, []);
  const last = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    if (!car && last.current === false && live?.gate === true)
      log((old) => [Date.now(), ...old]);
    last.current = live?.gate;
  }, [live]);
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
    if (pending) return;
    if (!live && demo) {
      if (command === "Open gate" && !sim[command])
        record((old) => [Date.now(), ...old]);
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
      wait(true);
      set("");
      const result = await request(url, "command", {
        command,
        rules,
        id: crypto.randomUUID(),
      });
      if (result.ok !== true) throw Error("Unconfirmed");
      set("Command acknowledged");
      await refresh();
    } catch {
      set("Command unconfirmed. Check the device.");
    } finally {
      wait(false);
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
  const simulation = !live && demo;
  const openings = simulation ? samples : events;
  const controls = car
    ? ([
        ["Doors locked", Lock, "Lock", "Unlock", live?.locked],
        ["Engine", Power, "Start engine", "Stop engine", live?.engine],
      ] as const)
    : ([
        ["Front gate", DoorOpen, "Open gate", "Close gate", live?.gate],
        ["Lighting", Lightbulb, "Lights on", "Lights off", live?.lights],
        ["Smart plug", Plug, "Plug on", "Plug off", live?.plug],
      ] as const);
  const trips = live?.trips || tripCache || [];
  return (
    <>
      {!page && (
        <>
          {car ? (
            <>
              <Turntable />
              <div className="tiles">
                <Tile
                  title="Location"
                  icon={MapPin}
                  value={live?.parked || "Parking & map"}
                />
                <Tile
                  title="Trips"
                  icon={Route}
                  value={trips.length + " recorded"}
                />
              </div>
              <div className="readings">
                <Gauge size={18} />
                {live?.speed ?? "—"} km/h <Fuel size={18} />
                {live?.fuel ?? "—"}% fuel
              </div>
            </>
          ) : (
            <button
              className="cover house"
              onClick={() => go("Gate activity")}
              aria-label="View gate openings"
            >
              <small>{simulation ? "Simulation" : "Recorded today"}</small>
              <strong>
                {
                  openings.filter(
                    (t) =>
                      new Date(t).toDateString() === new Date().toDateString(),
                  ).length
                }
              </strong>
              Gate openings
            </button>
          )}
          <section className="glass">
            {!live && (
              <Switch
                icon={FlaskConical}
                label="Local simulation"
                on={demo}
                change={() => {
                  toggle(!demo);
                  set("");
                }}
              />
            )}
            {controls.map(([label, Icon, yes, no, value]) =>
              live && value == null ? (
                <div key={yes}>
                  <small>{label} · State unknown</small>
                  {[yes, no].map((n) => (
                    <button
                      key={n}
                      disabled={pending}
                      onClick={() => action(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              ) : (
                <Switch
                  key={yes}
                  icon={Icon}
                  label={label}
                  disabled={pending || (!live && !demo)}
                  on={simulation ? !!sim[yes] : !!value}
                  change={() =>
                    action((simulation ? sim[yes] : value) ? no : yes)
                  }
                />
              ),
            )}
            {car && (
              <button
                disabled={pending || (!live && !demo)}
                onClick={() => action("Honk")}
                className="readings"
              >
                <Volume2 size={18} />
                Honk
              </button>
            )}
          </section>
          <div className="tiles">
            {!car && (
              <>
                <Tile
                  title="Gate activity"
                  value="Daily & weekly"
                  icon={ChartColumn}
                />
                <Tile title="Security" value="Camera snapshot" icon={Camera} />
              </>
            )}
            <Tile
              title="Automation"
              value={car ? "Movement alerts" : "Arrival & alerts"}
              icon={Bell}
            />
            <Tile
              title="Connection"
              value={live ? "Connected" : "Set up gateway"}
              icon={Settings2}
            />
          </div>
        </>
      )}
      {page === "Gate activity" && (
        <>
          <Activity
            label={(simulation ? "Simulated" : "Observed") + " gate openings"}
            rows={openings.map((time) => ({ time, pnl: 1 }))}
          />
          <section className="glass">
            <b>Opening history</b>
            <small>
              {simulation
                ? "Local simulation only"
                : "Counts closed-to-open changes while House is open. Short openings between 15-second checks may be missed."}
            </small>
            {openings.slice(0, 50).map((t) => (
              <p key={t}>{new Date(t).toLocaleString()}</p>
            ))}
          </section>
        </>
      )}
      {page === "Location" && (
        <div className="glass">
          {!live && "Connect a tracker to view your vehicle."}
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
          {live && <>Last parked · {live.parked || "—"}</>}
        </div>
      )}
      {page === "Security" && (
        <div className="glass">
          {live?.camera?.startsWith("https://") ? (
            <img alt="CCTV snapshot" src={live.camera} />
          ) : (
            "No camera snapshot available."
          )}
        </div>
      )}
      {message && <p role="status">{message}</p>}
      {page === "Automation" && (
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
      )}
      {page === "Trips" && (
        <div className="glass">
          <b>
            Trip history ·{" "}
            {trips.reduce((a, t) => a + t.distance, 0).toFixed(1)} km
          </b>
          {!trips.length && <small>No trips recorded yet</small>}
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
