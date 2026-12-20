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
  if (r.dot)
    return (
      <div className="mt-auto w-full max-w-2xl mx-auto p-5 text-base space-y-2">
        <p className="px-5 py-3 rounded-[26px] bg-[var(--soft)] w-fit">
          Hi{nick ? ", " + nick : ""}. I’m Dot.
        </p>
        <div className="rounded-[26px] p-4 bg-[var(--soft)] max-w-sm">
          What would you like help with today?
          {["Plan my week", "Draft a message for a customer"].map((t) => (
            <button
              key={t}
              className="block text-left mt-3 w-full bg-[var(--paper)] rounded-full px-4 py-3 font-medium"
              onClick={() => r.fill(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <motion.section
      key={r.model}
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="m-auto text-center w-full max-w-[738px] px-4 md:px-5 py-8 md:pt-16"
    >
      <Mark />
      <h1 className="text-[29px] md:text-[38px] tracking-[-.045em] font-[580] leading-tight [overflow-wrap:anywhere]">
        {heading}
      </h1>
      <p className="text-[var(--sub)] mt-2 text-[16px]">{subtitle}</p>
      <div className="flex flex-wrap justify-center gap-2.5 mt-8 md:grid md:grid-cols-3 md:gap-3.5 md:mt-12">
        {items.map(({ title, desc, text, icon: I }, i) => (
          <motion.button
            key={title}
            onClick={() => r.fill(text)}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.975 }}
            transition={{ type: "spring", stiffness: 390, damping: 28 }}
            className={
              "group isolate flex md:flex-col items-center md:items-start justify-start gap-2 bg-[var(--paper)] text-left rounded-full md:rounded-[26px] max-md:border border-[var(--border)] px-3 md:px-5 py-3 md:py-5 max-md:shadow-[0_2px_6px_rgba(0,0,0,.025)] hover:shadow-sm relative " +
              (i === 3 ? "md:hidden" : "")
            }
          >
            <span className="hidden md:contents">
              <Surface radius={i === 1 ? 38 : 26} />
            </span>
            <I
              className="size-5 md:size-[27px] md:mb-5"
              color={["#ef8241", "#345ce4", "#11a47e", "#e7a51d"][i]}
              weight="fill"
            />
            <ArrowUpRight
              size={17}
              className="hidden md:block absolute top-5 right-5 text-[var(--dim)] opacity-0 group-hover:opacity-100"
            />
            <span className="font-medium text-[13px] max-[349px]:text-[12px] md:text-[15px] tracking-[-.02em]">
              {title}
            </span>
            <span className="hidden md:block text-[13px] text-[var(--sub)] -mt-1">
              {desc}
            </span>
          </motion.button>
        ))}
      </div>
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
