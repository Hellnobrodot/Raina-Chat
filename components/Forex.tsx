import { Watch } from "./FXForm";
import { EyeIcon } from "@phosphor-icons/react/Eye";
import { useCaution } from "./Glass";
import { useRaina } from "@/lib/store";
import { Tile, Activity } from "./WorldUI";
import { ScanIcon as ScanLine } from "@phosphor-icons/react/Scan";
import { ShieldCheckIcon as ShieldCheck } from "@phosphor-icons/react/ShieldCheck";
import { ChartBarIcon as ChartColumn } from "@phosphor-icons/react/ChartBar";
import { SlidersHorizontalIcon as SlidersHorizontal } from "@phosphor-icons/react/SlidersHorizontal";
import { NotebookIcon as NotebookPen } from "@phosphor-icons/react/Notebook";
import { CalendarDotsIcon as CalendarDays } from "@phosphor-icons/react/CalendarDots";
import { BookOpenIcon as BookOpen } from "@phosphor-icons/react/BookOpen";
import { TrendUpIcon as TrendingUp } from "@phosphor-icons/react/TrendUp";

import { motion, animate } from "motion/react";
import { useState, useEffect, useRef } from "react";
import { useSaved } from "@/lib/worlds/local";
import { Trade, request, Snapshot } from "@/lib/worlds/api";
import { guard, parse, defaults, stopAllTrades } from "@/lib/worlds/fxi";
import { saveFile, getFile } from "@/lib/files";
const day = (time: number) => new Date(time).toISOString().slice(0, 10);
const money = (n: number) => "$" + n.toFixed(2);
type Book = { history: Trade[]; save: (t: Trade[]) => void };
export function Forex({
  url,
  live,
  history,
  save,
  refresh,
}: Book & { url: string; live?: Snapshot; refresh: () => void }) {
  const { worldPage: page, setWorldPage: go } = useRaina();
  const { ask, sheet } = useCaution();
  const [retryStop, retry] = useState(false);
  const gateway = useRef(live);
  gateway.current = live;
  const [g, set] = useSaved("risk", defaults),
    [lot, size] = useSaved("lot", 0.01),
    [capital, bank] = useSaved("capital", 500),
    [mode, choose] = useSaved("selectedMode", "Paper"),
    [signal, read] = useSaved("signal", ""),
    [message, say] = useState(""),
    [busy, wait] = useState(false),
    [locked, lock] = useSaved("lock", ""),
    [open, position] = useSaved<
      | (NonNullable<ReturnType<typeof parse>> & {
          lot: number;
          contract: number;
        })
      | null
    >("position", null),
    [quote, price] = useState<Snapshot>(),
    [manual, mark] = useState(""),
    [clock, tick] = useState(Date.now());
  const epoch = useRef(0),
    pending = useRef(false);
  const s = parse(signal),
    pair = open?.pair || s?.pair,
    paper = mode === "Paper" || !!open,
    closed = history.filter((t) => t.paper),
    today = closed.filter((t) => day(t.time) === day(clock)),
    balance = paper
      ? capital + closed.reduce((a, b) => a + b.pnl, 0)
      : (live?.balance ?? NaN);
  const quotePrice = quote?.quote,
    spot = paper && manual ? +manual : quotePrice;
  const contract =
    quote?.contract ??
    (paper && pair === "XAUUSD"
      ? 100
      : paper && pair && /^(EUR|GBP|NZD|AUD)USD$/.test(pair)
        ? 100000
        : NaN);
  const floating =
    open && spot
      ? (spot - open.entry) * open.sign * open.contract * open.lot
      : 0;
  const pnl = paper
    ? today.reduce((a, b) => a + b.pnl, 0) + floating
    : (live?.dayPnl ?? NaN);
  const count = paper ? today.length + Number(!!open) : (live?.count ?? NaN),
    risk = s ? Math.abs(s.entry - s.sl) * contract * lot : NaN;
  const hit = pnl <= -g.loss || pnl >= g.profit,
    blocked = hit || locked === day(clock);
  const reason = !s
    ? "Check signal format and stop direction"
    : blocked
      ? "Daily lock"
      : mode === "Off"
        ? "Trading off"
        : !paper && (!live?.riskEnforced || !quote?.contract)
          ? "Require a risk-enforcing gateway and contract quote"
          : !Number.isFinite(balance) || balance <= 0 || risk > balance
            ? "Insufficient balance"
            : guard(g, lot, s.pair, pnl, count, risk);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (hit && locked !== day(clock)) {
      lock(day(clock));
      if (url && !paper)
        stopAllTrades(url, false).catch(() => say("Remote stop unconfirmed"));
    }
  }, [hit, locked, clock]);
  useEffect(() => {
    price(undefined);
    mark("");
    if (!pair || !url) return;
    let current = true;
    async function poll() {
      try {
        const v = await request(url, "quote", { pair });
        if (current)
          price(
            v.quote && Number.isFinite(v.quote) && v.quote > 0 ? v : undefined,
          );
      } catch {
        if (current) price(undefined);
      }
    }
    poll();
    const id = setInterval(poll, 5000);
    return () => {
      current = false;
      clearInterval(id);
    };
  }, [pair, url]);
  function close() {
    if (!open || !spot || !Number.isFinite(spot) || spot <= 0)
      return say("Enter a valid exit price");
    save([
      {
        id: crypto.randomUUID(),
        paper: true,
        pair: open.pair,
        entry: open.entry,
        exit: spot,
        pnl: floating,
        time: Date.now(),
      },
      ...history,
    ]);
    position(null);
    say("Trade recorded. Open Journal to add your reason.");
  }
  useEffect(() => {
    if (
      open &&
      quotePrice &&
      !manual &&
      ((quotePrice - open.tp) * open.sign >= 0 ||
        (quotePrice - open.sl) * open.sign <= 0)
    )
      close();
  }, [quotePrice, open]);
  async function execute() {
    if (reason || !s || busy || pending.current || open)
      return say(reason || "Order pending");
    if (paper) {
      position({ ...s, contract, lot });
      mark("");
      say("Simulated entry at signal price");
      read("");
      return;
    }
    if (
      mode !== "Semi-auto" ||
      !(await ask(
        "Submit live order?",
        s.side +
          " " +
          lot +
          " lots of " +
          s.pair +
          " at " +
          s.entry +
          ". Real money is at risk. Check your stop and target.",
        "Submit live order",
      ))
    )
      return;
    if (!gateway.current?.riskEnforced || gateway.current !== live)
      return say("Gateway updated. Check your signal again.");
    pending.current = true;
    wait(true);
    const id = epoch.current;
    try {
      const result = await request(url, "order", {
        id: crypto.randomUUID(),
        ...s,
        lot,
        limits: g,
      });
      if (id === epoch.current) {
        say(result.ok ? "Order acknowledged" : "Order unconfirmed");
        read("");
        refresh();
      }
    } catch {
      say("Check broker before retrying");
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  async function stop(closeAll: boolean) {
    epoch.current++;
    choose("Off");
    say("Local orders disabled");
    if (!url) return;
    try {
      const res = await stopAllTrades(url, closeAll);
      retry(!res.ok);
      refresh();
      say(res.ok ? "Stop acknowledged" : "Remote stop unconfirmed");
    } catch {
      retry(true);
      say("Remote stop failed. Check your broker now.");
    }
  }
  async function upload(file: File, chart: boolean) {
    if (!url || file.size > 4000000)
      return say("Connect a vision gateway and select an image under 4 MB");
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = await request(url, chart ? "chart" : "ocr", {
          image: reader.result,
        });
        if (chart)
          say(
            [
              result.trend,
              result.breakout,
              result.support,
              result.resistance,
              result.verdict,
              result.reason,
            ].join(" · "),
          );
        else read(result.text || "");
      } catch {
        say("Image analysis failed");
      }
    };
    reader.readAsDataURL(file);
  }
  const rows = history.filter((t) => !!t.paper === paper);
  return (
    <>
      {!page && (
        <>
          <button className="cover balance" onClick={() => go("Performance")}>
            <small>{paper ? "Paper" : "MT5"} balance · USD</small>
            <strong>{Number.isFinite(balance) ? money(balance) : "—"}</strong>
            <span>
              Equity {paper ? money(balance + floating) : (live?.equity ?? "—")}
            </span>
            <div className="flex justify-between mt-5">
              <span>Today {Number.isFinite(pnl) ? money(pnl) : "—"}</span>
              <span>{Number.isFinite(count) ? count : "—"} trades</span>
            </div>
          </button>
          <div className="tiles">
            <Tile
              icon={ScanLine}
              title={open ? "Position" : "Signal reader"}
              value={open ? open.pair : "Text or screenshot"}
            />
            <Tile
              icon={ChartColumn}
              title="Performance"
              value={rows.length + " closed trades"}
            />
            <Tile icon={SlidersHorizontal} title="Trading mode" value={mode} />
            <Tile
              icon={ShieldCheck}
              title="Risk Guard"
              value={blocked ? "Locked" : "Daily limit " + money(g.loss)}
            />
          </div>
          <button className="watch-link" onClick={() => go("Market watch")}>
            <EyeIcon weight="fill" size={25} />
            Market watch <small>Timed quotes & AI review</small>
          </button>
        </>
      )}
      {page === "Market watch" && <Watch url={url} connected={!!live} />}
      <div className="fx-status">
        {sheet}
        {live &&
          (retryStop ||
            live.autoActive ||
            mode === "Live auto scalp" ||
            mode === "Semi-auto") && (
            <div className="stoprow">
              <button
                onClick={async () => {
                  if (
                    await ask(
                      "Stop trading?",
                      "This requests a halt to new orders. Existing positions remain open and can still lose money.",
                      "Stop new orders",
                    )
                  )
                    stop(false);
                }}
              >
                Stop trading
              </button>
              <button
                onClick={async () => {
                  if (
                    await ask(
                      "Close every live position?",
                      "This sends a live close request for all positions. Real losses may be realized. Verify the result at your broker.",
                      "Stop and close all",
                    )
                  )
                    stop(true);
                }}
              >
                Stop & close all
              </button>
            </div>
          )}
        {!live && mode === "Live auto scalp" && (
          <small>
            Gateway offline. Automation may still be running. Check your broker.
          </small>
        )}
        <p role="status">{message}</p>
      </div>
      {blocked && (
        <div
          className="glass"
          style={{ background: "#b91c1c", color: "white" }}
        >
          Locked for today. Raina protected you.
          <button
            onClick={async () => {
              if (hit) return say("Daily threshold is still active");
              if (
                await ask(
                  "Unlock trading for today?",
                  "This removes the local lock. Your risk limits will still apply.",
                  "Unlock",
                )
              )
                lock("");
            }}
          >
            Unlock
          </button>
        </div>
      )}
      {page === "Performance" && (
        <>
          <Activity
            cash
            rows={rows}
            label={(paper ? "Paper" : "MT5") + " · Realized profit & loss"}
          />
          <div className="glass">
            <b>Closed trades</b>
            {!rows.length && "No closed trades yet."}
            {rows.map((t) => (
              <p key={t.id}>
                {t.pair} · {money(t.pnl)}
                <small>{new Date(t.time).toLocaleString()}</small>
              </p>
            ))}
          </div>
        </>
      )}
      {page === "Trading mode" && (
        <div className="glass">
          <b>
            {paper
              ? "Paper Trading Mode"
              : mode === "Live auto scalp"
                ? live?.autoActive
                  ? "Auto active"
                  : "Auto requested · verify broker"
                : mode}
          </b>
          <div className="grid grid-cols-2 gap-2">
            {["Off", "Paper", "Semi-auto", "Live auto scalp"].map((n) => (
              <button
                className={mode === n ? "primary" : "pill"}
                key={n}
                disabled={
                  busy || !!open || (!live && n !== "Paper" && n !== "Off")
                }
                onClick={async () => {
                  if (n === mode) return;
                  if (mode === "Live auto scalp" || live?.autoActive)
                    return say("Stop live automation first");
                  if (
                    n === "Semi-auto" &&
                    !(await ask(
                      "Enable live order review?",
                      "FXI can submit real orders after you confirm each signal. Trading can lose money.",
                      "Enable review",
                    ))
                  )
                    return;
                  if (n === "Live auto scalp") {
                    if (
                      blocked ||
                      !Number.isFinite(live?.balance) ||
                      !live?.riskEnforced ||
                      !live ||
                      guard(
                        g,
                        g.lot,
                        "",
                        live.dayPnl ?? NaN,
                        live.count ?? NaN,
                        1,
                      ) ||
                      !(await ask(
                        "Allow FXI to scalp automatically?",
                        "Your connected bot can place repeated live trades without asking again, even after you leave. You can lose real money. Daily loss limit " +
                          money(g.loss) +
                          ", maximum " +
                          g.lot +
                          " lots and " +
                          g.trades +
                          " trades. Stop automation here or at the broker.",
                        "Allow live scalping",
                      ))
                    )
                      return say("Check risk limits and confirm live mode");
                    if (gateway.current !== live)
                      return say(
                        "Gateway updated. Review the latest limits and try again.",
                      );
                    const id = epoch.current;
                    wait(true);
                    try {
                      const a = await request(url, "auto", {
                        limits: g,
                        id: crypto.randomUUID(),
                      });
                      if (id !== epoch.current || !a.ok)
                        return say("Verify bot state");
                    } catch {
                      return say("Auto state unknown. Check broker.");
                    } finally {
                      wait(false);
                    }
                  }
                  choose(n);
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <p>
            Balance{" "}
            {Number.isFinite(balance) ? <Amount value={balance} /> : "—"} ·
            Equity {paper ? money(balance + floating) : (live?.equity ?? "—")} ·
            Margin {paper ? "—" : (live?.margin ?? "—")}
          </p>
          <p>
            Today {Number.isFinite(pnl) ? <Amount value={pnl} /> : "—"} ·{" "}
            {Number.isFinite(count) ? count : "—"} trades
          </p>
          <progress
            className="w-full"
            style={{
              accentColor:
                -pnl >= g.loss
                  ? "red"
                  : -pnl >= g.loss * 0.6
                    ? "orange"
                    : "green",
            }}
            value={Number.isFinite(pnl) ? Math.max(0, -pnl) : 0}
            max={g.loss || 1}
          />
        </div>
      )}
      {page === "Risk Guard" && (
        <div className="glass">
          <b>Risk Guard · UTC</b>
          <fieldset disabled={!!open || mode === "Live auto scalp" || busy}>
            {(Object.keys(g) as (keyof typeof defaults)[]).map((k, i) => (
              <label key={k}>
                {
                  [
                    "Max daily loss ($)",
                    "Max daily profit ($)",
                    "Max lots",
                    "Trades per day",
                    "Start",
                    "End",
                    "Friday cutoff",
                    "Blocked pairs",
                  ][i]
                }
                <input
                  type={i < 4 ? "number" : i === 7 ? "text" : "time"}
                  value={g[k]}
                  onChange={(e) =>
                    set({ ...g, [k]: i < 4 ? +e.target.value : e.target.value })
                  }
                />
              </label>
            ))}
            <label>
              Paper starting USD
              <input
                type="number"
                value={capital}
                onChange={(e) => bank(+e.target.value)}
              />
            </label>
          </fieldset>
        </div>
      )}
      {(page === "Position" || page === "Signal reader") &&
        (open ? (
          <div className="glass">
            <b>
              Paper · {open.side} {open.pair} @ {open.entry}
            </b>
            <p>
              SL {open.sl} · TP {open.tp}
            </p>
            <label>
              Manual exit or gateway quote
              <input
                type="number"
                value={manual}
                placeholder={String(quotePrice || "")}
                onChange={(e) => mark(e.target.value)}
              />
            </label>
            <button onClick={close}>Close paper trade {money(floating)}</button>
          </div>
        ) : (
          <div className="glass">
            <b>Signal reader</b>
            <textarea
              value={signal}
              placeholder="BUY XAUUSD 2650 SL 2640 TP 2670"
              onChange={(e) => read(e.target.value)}
            />
            <label>
              Lots
              <input
                type="number"
                step=".01"
                value={lot}
                onChange={(e) => size(+e.target.value)}
              />
            </label>
            {["Read screenshot", "Analyze chart"].map((n, i) => (
              <label key={n}>
                {n}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload(f, !!i);
                  }}
                />
              </label>
            ))}
            {s && (
              <motion.div
                data-swipe
                className="glass touch-pan-y"
                drag="x"
                dragSnapToOrigin
                onDragEnd={(_, info) => {
                  if (info.offset.x > 75) execute();
                  if (info.offset.x < -75) read("");
                }}
              >
                <b>
                  {s.side} {s.pair} @ {s.entry}
                </b>
                <p>
                  SL {s.sl} · TP {s.tp}
                </p>
                <p>
                  {Number.isFinite(risk) && balance > 0
                    ? "Risk " +
                      money(risk) +
                      " (" +
                      ((risk / balance) * 100).toFixed(2) +
                      "%)"
                    : "Risk unavailable"}
                </p>
                {reason || "← Skip · Execute →"}
                {paper && !quote && (
                  <small>
                    Manual simulation · assumed contract {contract || "unknown"}{" "}
                    units per lot
                  </small>
                )}
              </motion.div>
            )}
          </div>
        ))}
    </>
  );
}
export function Journal({
  trades,
  save,
}: {
  trades: Trade[];
  save: (t: Trade[]) => void;
}) {
  const [notes, set] = useSaved<Record<string, string>>("notes", {}),
    [voices, store] = useSaved<Record<string, string>>("voices", {}),
    [record, rec] = useState(""),
    mic = useRef<MediaRecorder | null>(null),
    [error, fail] = useState("");
  useEffect(
    () => () => {
      mic.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function voice(id: string) {
    if (record) {
      mic.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const m = (mic.current = new MediaRecorder(stream));
      rec(id);
      m.ondataavailable = async (e) => {
        stream.getTracks().forEach((t) => t.stop());
        rec("");
        try {
          const f = await saveFile(
            new File([e.data], "voice.webm", { type: e.data.type }),
          );
          store({ ...voices, [id]: f.id });
        } catch {
          fail("Recording could not be saved");
        }
      };
      m.start();
    } catch {
      fail("Microphone unavailable");
    }
  }
  const [removed, hide] = useSaved<string[]>("removed", []);
  const sum = trades.reduce((v, t) => v + t.pnl, 0);
  function rank(pair: boolean) {
    const totals: Record<string, number> = {};
    for (const t of trades) {
      const k = pair ? t.pair : day(t.time);
      totals[k] = (totals[k] || 0) + t.pnl;
    }
    return Object.keys(totals).sort(
      (a, b) => (totals[b] - totals[a]) * (pair ? 1 : -1),
    )[0];
  }
  const { worldPage: page, setWorldPage: go, backScreen } = useRaina();
  const [diary, write] = useSaved<Record<string, string>>("reflections", {});
  const date = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return localDay(d);
  };
  function localDay(d: Date) {
    return day(+d - d.getTimezoneOffset() * 60000);
  }
  const [selected, select] = useState(() => date(0));
  const entries = Object.keys(diary)
    .filter((k) => diary[k].trim())
    .sort()
    .reverse();
  const days = new Set(entries);
  let streak = 0;
  const offset = days.has(date(0)) ? 0 : 1;
  while (days.has(date(-offset - streak))) streak++;
  const visible = trades.filter((t) => !removed.includes(t.id));
  const openDate = (k: string) => {
    select(k);
    go("Reflection");
  };
  const [week, move] = useState(0);
  return (
    <>
      {!page && (
        <>
          <button className="cover journal" onClick={() => openDate(date(0))}>
            <small>
              {new Date().toLocaleDateString("en", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </small>
            <strong>
              {streak} day{streak === 1 ? "" : "s"}
            </strong>
            Writing streak ·{" "}
            {days.has(date(0)) ? "Continue writing" : "Write today"}
          </button>
          <div className="tiles">
            <Tile title="Reflection" value="Daily notes" icon={NotebookPen} />
            <Tile
              title="Calendar"
              value={entries.length + " entries"}
              icon={CalendarDays}
            />
            <Tile
              title="Trade log"
              value={visible.length + " records"}
              icon={BookOpen}
            />
            <Tile title="Insights" value="Wins & losses" icon={TrendingUp} />
          </div>
          <section className="glass">
            <b>Recent reflections</b>
            {!entries.length && (
              <small>Save your first thought with Write today.</small>
            )}
            {entries.slice(0, 3).map((k) => (
              <button
                key={k}
                className="text-left truncate"
                onClick={() => openDate(k)}
              >
                <small>{k}</small>
                {diary[k]}
              </button>
            ))}
          </section>
        </>
      )}
      {page === "Reflection" && (
        <section className="glass">
          <label>
            Entry date
            <input
              type="date"
              value={selected}
              max={date(0)}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid)
                  select(e.target.value);
              }}
            />
          </label>
          <textarea
            rows={10}
            aria-label="Daily reflection"
            placeholder="What did you learn today?"
            value={diary[selected] || ""}
            onChange={(e) => write({ ...diary, [selected]: e.target.value })}
          />
          <small>Saved on this device</small>
          <button
            className="primary"
            onClick={() => {
              select(date(0));
              backScreen();
            }}
          >
            Done
          </button>
        </section>
      )}
      {page === "Calendar" && (
        <section className="glass">
          <div className="flex justify-between">
            <button onClick={() => move(week + 1)}>Earlier</button>
            <button disabled={!week} onClick={() => move(week - 1)}>
              Later
            </button>
          </div>
          {Array.from({ length: 7 }, (_, i) => date(-week * 7 - i)).map((k) => (
            <button
              className="text-left truncate"
              key={k}
              onClick={() => openDate(k)}
            >
              <small>{k}</small>
              {diary[k]?.trim() || "Add reflection"}
            </button>
          ))}
        </section>
      )}
      {page === "Insights" && (
        <>
          <Activity
            rows={trades}
            cash
            label="Paper + MT5 · Realized profit & loss"
          />
          <div className="glass">
            {trades.length ? (
              <>
                <b>
                  <Amount value={sum} /> ·{" "}
                  {Math.round(
                    (100 * trades.filter((t) => t.pnl > 0).length) /
                      trades.length,
                  )}
                  % wins
                </b>
                <p>
                  <Curve rows={trades} />
                  Best pair {rank(true)} · Worst day {rank(false)}
                </p>
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (n, i) => {
                    const ts = trades.filter(
                      (t) => new Date(t.time).getUTCDay() === i,
                    );
                    return ts.length ? (
                      <small key={n}>
                        {n} ·{" "}
                        {Math.round(
                          (ts.filter((t) => t.pnl < 0).length * 100) /
                            ts.length,
                        )}
                        % losses across {ts.length} trades
                      </small>
                    ) : null;
                  },
                )}
              </>
            ) : (
              "No closed trades yet."
            )}
          </div>
        </>
      )}
      {page === "Trade log" && (
        <>
          {error}
          {!visible.length && (
            <div className="glass">
              Closed trades will appear here for text and voice notes.
            </div>
          )}
          {visible.map((t) => (
            <motion.div
              key={t.id}
              data-swipe
              drag="x"
              dragSnapToOrigin
              onDragEnd={(_, info) => {
                if (
                  info.offset.x < -90 &&
                  confirm(
                    "Remove journal entry? Trade totals remain in analytics.",
                  )
                )
                  hide([...removed, t.id]);
              }}
              className="glass touch-pan-y"
            >
              <b>
                {t.paper ? "Paper" : "MT5"} · {t.pair} · {money(t.pnl)}
              </b>
              <small>
                {new Date(t.time).toLocaleString()} · {t.entry} → {t.exit}
              </small>
              {t.screenshot?.startsWith("https://") && (
                <img src={t.screenshot} alt="Trade" />
              )}
              <textarea
                placeholder="Why did you take this?"
                value={notes[t.id] || ""}
                onChange={(e) => set({ ...notes, [t.id]: e.target.value })}
              />
              <button
                disabled={!!record && record !== t.id}
                onClick={() => voice(t.id)}
              >
                {record ? "Finish recording" : "Voice note"}
              </button>
              {voices[t.id] && (
                <button
                  onClick={async () => {
                    const blob = await getFile(voices[t.id]);
                    if (blob) {
                      const audio = new Audio(URL.createObjectURL(blob));
                      audio.onended = () => URL.revokeObjectURL(audio.src);
                      audio.play();
                    }
                  }}
                >
                  Play
                </button>
              )}
            </motion.div>
          ))}
        </>
      )}
    </>
  );
}
function Amount({ value }: { value: number }) {
  const el = useRef<HTMLSpanElement>(null),
    prev = useRef(0);
  useEffect(() => {
    const start = prev.current;
    prev.current = value;
    const ctrl = animate(start, value, {
      duration: 0.38,
      onUpdate: (n) => {
        if (el.current) el.current.textContent = money(n);
      },
    });
    return () => ctrl.stop();
  }, [value]);
  return (
    <motion.span
      ref={el}
      key={value}
      initial={{ color: value > prev.current ? "#16935c" : "#c73939" }}
      animate={{ color: "var(--ink)" }}
    >
      {money(value)}
    </motion.span>
  );
}
function Curve({ rows }: { rows: Trade[] }) {
  const totals = [0];
  for (const t of [...rows].sort((a, b) => a.time - b.time))
    totals.push(totals.at(-1)! + t.pnl);
  const min = Math.min(...totals),
    max = Math.max(...totals);
  return (
    <svg viewBox="0 0 300 72" aria-label="Cumulative closed profit and loss">
      <motion.polyline
        stroke="#0466C8"
        strokeWidth="2.5"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        points={totals
          .map((v, i) =>
            [
              (i * 298) / rows.length + 1,
              68 - (64 * (v - min)) / (max - min || 1),
            ].join(","),
          )
          .join(" ")}
      />
    </svg>
  );
}
