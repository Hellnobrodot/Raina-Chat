import StudioPanel from "./StudioPanel";
import { Desk } from "./RainaTools";
import { useEffect } from "react";
import { request } from "@/lib/worlds/api";
function AccountBalance() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    let mounted = true;
    async function update() {
      try {
        if (!local && !sessionStorage.getItem("fxi-view")) {
          if (mounted) setLabel("");
          return;
        }
        const a = await request(local ? "local-mt5" : "desktop-mt5", "status");
        if (mounted)
          setLabel(
            a.status === "Connected" && typeof a.balance === "number"
              ? a.balance.toFixed(2) +
                  " " +
                  (a.currency || "") +
                  (a.positions ? " · " + a.positions.length + " open" : "")
              : "",
          );
      } catch {
        if (mounted) setLabel("");
      }
    }
    update();
    const timer = setInterval(update, 15000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);
  return label ? (
    <small style={{ textAlign: "center" }}>MT5 balance · {label}</small>
  ) : null;
}
import Temporary from "./Temporary";
import { Mark } from "./Mark";
import { useRef, useState, useLayoutEffect } from "react";
import { ArrowUpRight, ArrowDown, Copy, Download, X } from "lucide-react";
import { useRaina } from "@/lib/store";
import { suggestions, models, download, assistants } from "@/lib/data";
import { Icon } from "./UI";
import Composer from "./Composer";
import { motion } from "motion/react";
import ChatMessage from "./ChatMessage";
function Welcome() {
  const r = useRaina(),
    a = assistants.find((a) => a.name === r.assistant);
  const nick = r.settings.nickname.trim().split(/\s+/)[0];
  const greet = (
    { English: "Welcome", French: "Bienvenue", Twi: "Akwaaba" } as Record<
      string,
      string
    >
  )[r.settings.language];
  const heading = r.temp
    ? "Temporary chat"
    : r.project?.title ||
      a?.name ||
      (r.model === 1
        ? "What are we building?"
        : r.model
          ? models[r.model].name
          : greet + (nick ? ", " + nick : "") + "!");
  const subtitle = r.temp
    ? "This chat won’t appear in your history."
    : r.project?.description ||
      a?.desc ||
      (r.model
        ? models[r.model].desc
        : (
            {
              English: "How can I help you today?",
              French: "Comment puis-je vous aider ?",
              Twi: "Dɛn na metumi de aboa wo?",
            } as Record<string, string>
          )[r.settings.language]);
  const items =
    r.model === 5
      ? ["Check BTC now", "Watch ETH for a BUY", "Explain scalping"].map(
          (title) => ({ title, text: title, desc: "FXI chat" }),
        )
      : r.model === 1
        ? [
            {
              title: "Build a website",
              desc: "Start with a portfolio",
              text: "Build a portfolio website",
            },
            {
              title: "Write a function",
              desc: "Work with JavaScript",
              text: "Write a JavaScript function to double the numbers in an array",
            },
            {
              title: "Explain code",
              desc: "Understand a snippet",
              text: "Explain this code line by line: ",
            },
          ]
        : r.model === 2
          ? ['/motion "Raina" #071B4D', "Ocean waves", "Night sky"].map(
              (title) => ({
                title,
                text: title,
                desc: title.startsWith("/")
                  ? "Render a logo reveal"
                  : "Generate on desktop",
              }),
            )
          : r.model === 3
            ? ["Architecture", "World history", "Climate"].map((title) => ({
                title,
                text: title,
                desc: "Look up sources",
              }))
            : [
                { ...suggestions[0] },
                { ...suggestions[2] },
                {
                  ...suggestions[3],
                  desc: "Map out a new idea",
                },
                { ...suggestions[1] },
              ];
  return (
    <motion.section
      key={r.model}
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="m-auto text-center w-full max-w-[738px] px-4 md:px-5 py-3 md:pt-8"
    >
      <Mark />
      <h1 className="text-[29px] md:text-[38px] tracking-[-.045em] font-[580] leading-tight [overflow-wrap:anywhere]">
        {heading}
      </h1>
      <p className="text-[var(--sub)] mt-2 text-[16px]">{subtitle}</p>
      {r.settings.suggestions && (
        <div className="grid grid-cols-2 gap-3 mt-6 mx-auto max-w-lg">
          {items.map(({ title, text }, i) => (
            <motion.button
              whileHover={{ y: -3, scale: 1.018 }}
              whileTap={{ scale: 0.955, y: 1 }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 390,
                damping: 26,
                opacity: { delay: i * 0.045, duration: 0.22 },
              }}
              key={title}
              onClick={() => r.fill(text)}
              className={
                "relative isolate overflow-hidden rounded-[20px] bg-[#f7f7f7] text-[#202024] min-h-28 md:min-h-36 flex items-end justify-center px-2 pb-1.5 md:pb-2 text-sm font-medium " +
                (items.length === 3 && i === 2 ? "col-span-2" : "")
              }
            >
              {r.model === 0 || r.model === 1 ? (
                <motion.img
                  alt=""
                  draggable={false}
                  className="absolute top-0 inset-x-0 w-full h-[78%] object-cover object-center -z-10 [mask-image:linear-gradient(black_86%,transparent)]"
                  style={
                    r.model === 1 && i === 2
                      ? { objectFit: "contain", background: "#d1f4ec" }
                      : undefined
                  }
                  src={"/scenes/prompt" + (r.model === 1 ? i + 4 : i) + ".webp"}
                  whileTap={{ scale: 1.06 }}
                />
              ) : (
                <img
                  alt=""
                  className="absolute inset-0 -z-10 w-full h-full object-cover [mask-image:linear-gradient(black_46%,transparent_82%)]"
                  src={"/scenes/texture" + [3, 1, 2][i] + ".svg"}
                />
              )}
              <span className="bg-[#f7f7f7]/75 rounded-lg px-1">{title}</span>
            </motion.button>
          ))}
        </div>
      )}
    </motion.section>
  );
}
export default function Chat() {
  const r = useRaina(),
    ref = useRef<HTMLDivElement>(null),
    [away, setAway] = useState(false),
    follow = useRef(true);
  const msgs = r.current?.messages || [];
  useLayoutEffect(() => {
    follow.current = true;
    setAway(false);
  }, [r.route, msgs.length, r.model]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && follow.current) el.scrollTop = el.scrollHeight;
  }, [msgs, r.partial, r.route, r.busy, r.model]);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={ref}
        className="flex flex-col min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain"
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current =
            el.scrollHeight - el.clientHeight - el.scrollTop < 90;
          setAway(!follow.current);
        }}
      >
        {msgs.length ? (
          <div
            className="w-full max-w-[800px] mx-auto px-5 pt-5 pb-7"
            key={r.route}
          >
            {msgs.map((m, i) => (
              <ChatMessage key={m.id} m={m} index={i} />
            ))}
            {r.busy &&
              (r.partial ? (
                <ChatMessage
                  m={{ id: "stream", role: "assistant", text: r.partial }}
                  index={msgs.length}
                  stream
                />
              ) : (
                <div className="answer">
                  <div role="status" aria-label="Thinking">
                    <Mark thinking />
                  </div>
                </div>
              ))}
            {!r.busy && msgs.at(-1)?.role === "user" && (
              <button className="pill" onClick={() => r.send(msgs.length)}>
                Retry response
              </button>
            )}
          </div>
        ) : r.temp ? (
          <Temporary />
        ) : (
          <Welcome />
        )}
      </div>
      {away && msgs.length > 0 && (
        <div className="toBottom">
          <Icon
            label="Scroll to bottom"
            icon={ArrowDown}
            onClick={() =>
              ref.current?.scrollTo({
                top: ref.current.scrollHeight,
                behavior: "smooth",
              })
            }
          />
        </div>
      )}
      {r.model === 5 ? (
        <Desk key={r.route} messages={msgs} />
      ) : (
        <AccountBalance />
      )}
      <StudioPanel />
      <Composer />
      {r.canvas && (
        <section className="canvas">
          <header>
            <h2 className="grow">Canvas</h2>
            <Icon
              icon={Copy}
              label="Copy"
              onClick={() => r.copy(r.canvasText)}
            />
            <Icon
              icon={Download}
              label="Download"
              onClick={() => download(new Blob([r.canvasText]), "raina.md")}
            />
            <Icon
              icon={X}
              label="Close canvas"
              onClick={() => r.setCanvas(false)}
            />
          </header>
          <textarea
            aria-label="Canvas"
            value={r.canvasText}
            onChange={(e) => r.setCanvasText(e.target.value)}
          />
        </section>
      )}
    </div>
  );
}
