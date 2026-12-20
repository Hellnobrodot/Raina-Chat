import { Mark } from "./Mark";
import { useRef, useState, useLayoutEffect } from "react";
import { ArrowUpRight, ArrowDown, Copy, Download, X } from "lucide-react";
import { useRaina } from "@/lib/store";
import { suggestions, models, download, assistants } from "@/lib/data";
import { Icon } from "./UI";
import Composer from "./Composer";
import { Surface } from "./Surface";
import { motion } from "motion/react";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/EnvelopeSimple";
import { LightbulbIcon } from "@phosphor-icons/react/Lightbulb";
import { CodeBlockIcon } from "@phosphor-icons/react/CodeBlock";
import { ChartBarIcon } from "@phosphor-icons/react/ChartBar";
import { ImagesIcon } from "@phosphor-icons/react/Images";
import { FileTextIcon } from "@phosphor-icons/react/FileText";
import { GlobeIcon } from "@phosphor-icons/react/Globe";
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
    r.model === 1
      ? [
          {
            title: "Build a website",
            desc: "Start with a portfolio",
            text: "Build a portfolio website",
            icon: CodeBlockIcon,
          },
          {
            title: "Write a function",
            desc: "Work with JavaScript",
            text: "Write a JavaScript function to double the numbers in an array",
            icon: FileTextIcon,
          },
          {
            title: "Explain code",
            desc: "Understand a snippet",
            text: "Explain this code line by line: ",
            icon: LightbulbIcon,
          },
        ]
      : r.model === 2
        ? ["Blue hour", "Ocean waves", "Night sky"].map((title) => ({
            title,
            text: title,
            desc: "Create a title card",
            icon: ImagesIcon,
          }))
        : r.model === 3
          ? ["Architecture", "World history", "Climate"].map((title) => ({
              title,
              text: title,
              desc: "Look up sources",
              icon: GlobeIcon,
            }))
          : [
              { ...suggestions[0], icon: EnvelopeSimpleIcon },
              { ...suggestions[2], icon: CodeBlockIcon },
              {
                ...suggestions[3],
                desc: "Map out a new idea",
                icon: ChartBarIcon,
              },
              { ...suggestions[1], icon: LightbulbIcon },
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
      <div className="grid grid-cols-2 gap-3 mt-6 mx-auto max-w-lg">
        {items.map(({ title, text }, i) => (
          <motion.button
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", delay: i * 0.03 }}
            key={title}
            onClick={() => r.fill(text)}
            className={
              "relative isolate min-h-28 p-3 flex flex-col items-center justify-center gap-2 text-sm font-medium " +
              (items.length === 3 && i === 2 ? "col-span-2" : "")
            }
          >
            <Surface radius={[22, 29, 29, 22][i]} />
            <img
              alt=""
              className="size-14 drop-shadow-md"
              src={
                "/art/" +
                (r.model === 1
                  ? ["laptop", "gear", "books"]
                  : r.model
                    ? [
                        "globe-showing-europe-africa",
                        "telescope",
                        "artist-palette",
                      ]
                    : [
                        "incoming-envelope",
                        "laptop",
                        "briefcase",
                        "light-bulb",
                      ])[i] +
                ".svg"
              }
            />
            {title}
          </motion.button>
        ))}
      </div>{" "}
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
  }, [r.route, msgs.length]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && follow.current) el.scrollTop = el.scrollHeight;
  }, [msgs, r.partial, r.route, r.busy]);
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
                  <div className="dots" role="status" aria-label="Thinking">
                    <motion.span
                      className="block size-3 rounded-full bg-[var(--ink)]"
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                    />
                  </div>
                </div>
              ))}
            {!r.busy && msgs.at(-1)?.role === "user" && (
              <button className="pill" onClick={() => r.send(msgs.length)}>
                Retry response
              </button>
            )}
          </div>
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
