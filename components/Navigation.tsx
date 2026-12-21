import { CirclesFourIcon } from "@phosphor-icons/react/CirclesFour";
import { Surface } from "./Surface";
import { motion } from "motion/react";
import { Search, Settings, Mic, Pin, X } from "lucide-react";
import { useRaina } from "@/lib/store";
import { useState, useRef, useEffect } from "react";
import { House } from "lucide-react";
function HouseIcon({
  size,
  color,
  className,
}: {
  size: number;
  color?: string;
  className?: string;
  weight?: string;
}) {
  return (
    <House size={size} color={color} className={className} strokeWidth={1.85} />
  );
}
import { ChatCircleDotsIcon } from "@phosphor-icons/react/ChatCircleDots";
import { NoteIcon } from "@phosphor-icons/react/Note";
import { FolderSimpleIcon } from "@phosphor-icons/react/FolderSimple";
import { ImagesIcon } from "@phosphor-icons/react/Images";
function RainaIcon({ size }: { size: number }) {
  return (
    <img
      alt=""
      src="/icon.svg"
      width={size}
      height={size}
      className="rounded-lg"
    />
  );
}
import { TerminalWindowIcon } from "@phosphor-icons/react/TerminalWindow";
import { PlugsConnectedIcon } from "@phosphor-icons/react/PlugsConnected";
import { FadersHorizontalIcon } from "@phosphor-icons/react/FadersHorizontal";
import { SquaresFourIcon } from "@phosphor-icons/react/SquaresFour";
import { MenuButton } from "./TopBar";
import { Icon } from "./UI";
export const spring = {
  type: "spring",
  stiffness: 420,
  damping: 38,
  mass: 0.9,
} as const;
export const tabs = [
  { name: "Home", icon: HouseIcon },
  { name: "AETHER", icon: ChatCircleDotsIcon },
  { name: "More", icon: CirclesFourIcon },
];
export const shortcuts = [
  { name: "Space", icon: NoteIcon, color: "#e9a000", path: "library" },
  {
    name: "Projects",
    icon: FolderSimpleIcon,
    color: "#0466C8",
    path: "projects",
  },
  { name: "Images", icon: ImagesIcon, color: "#0466C8", path: "images" },
  {
    name: "Raina Motion",
    icon: RainaIcon,
    color: "#0466C8",
    path: "raina-motion",
  },
  {
    name: "OPK Developer",
    icon: TerminalWindowIcon,
    color: "#0466C8",
    path: "opk",
  },
  {
    name: "Plugins",
    icon: PlugsConnectedIcon,
    color: "#00a884",
    path: "Plugins",
  },
  {
    name: "Customize",
    icon: FadersHorizontalIcon,
    color: "#9858d2",
    path: "Personalization",
  },
  {
    name: "Explore Rainas",
    icon: SquaresFourIcon,
    color: "#0466C8",
    path: "explore",
  },
];
export function useNavigation() {
  const r = useRaina();
  function navigate(index: number) {
    r.setDrawer(false);
    r.setPop(null);
    if (index === 2) {
      r.setHub(true);
      return;
    }
    if (index === 1) {
      r.openDot();
      return;
    }
    r.setHub(false);
    if (!r.isHome) r.go();
    else r.returnHome();
  }
  function open(path: string) {
    if (path === "opk") {
      if (r.dot) r.returnHome(1);
      else r.selectModel(1);
    } else if (["Plugins", "Personalization"].includes(path))
      r.settingsOpen(path);
    else r.go(path);
  }
  return { navigate, open, index: r.hub ? 2 : r.dot ? 1 : 0 };
}
export function BottomNav() {
  const { ready } = useRaina();
  const { navigate, index } = useNavigation();
  return (
    <nav
      aria-label="Main navigation"
      className="flex md:hidden items-center justify-around pt-1.5 px-[11%] pb-[max(10px,env(safe-area-inset-bottom))]"
    >
      {tabs.map(({ name, icon: I }, i) => (
        <motion.button
          whileTap={{ scale: 0.91 }}
          key={name}
          className="relative w-[68px] h-11 flex items-center justify-center rounded-full"
          aria-label={name}
          disabled={!ready}
          aria-current={index === i ? "page" : undefined}
          onClick={() => navigate(i)}
        >
          {index === i && (
            <motion.span
              transition={spring}
              layoutId="active-tab"
              className="absolute inset-x-0 inset-y-0.5 rounded-full bg-[var(--soft)]"
            />
          )}
          <I
            size={26}
            className="relative"
            color={index === i ? "#0466C8" : "#797979"}
            weight={index === i ? "fill" : "bold"}
          />
        </motion.button>
      ))}
    </nav>
  );
}
function Shortcut({
  item,
  order,
}: {
  item: (typeof shortcuts)[number];
  order: number;
}) {
  const { open } = useNavigation(),
    r = useRaina(),
    { name, icon: I, color, path } = item;
  const held = useRef(false),
    pinned = r.pinTool === name;
  return (
    <motion.button
      layout
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        layout: spring,
        opacity: { duration: 0.18, delay: order * 0.025 },
        y: { ...spring, delay: order * 0.025 },
      }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.96 }}
      onPointerDown={() => (held.current = false)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (!held.current) open(path);
      }}
      onKeyDown={(e) => {
        if (e.key.toLowerCase() === "p") r.pinShortcut(name);
      }}
      className="relative flex flex-col justify-between items-start isolate rounded-[25px] min-h-[clamp(96px,14dvh,128px)] p-5 text-left text-[clamp(15px,4.3vw,18px)] font-medium tracking-tight select-none md:min-h-32 md:rounded-3xl md:text-base"
      title={pinned ? "Hold to unpin" : "Hold to pin"}
    >
      <Surface radius={27} />
      <LongPress
        onHold={() => {
          held.current = true;
          r.pinShortcut(name);
        }}
      />
      <span>{name}</span>
      <I size={27} weight="fill" color={color} />
      {pinned && <Pin size={15} className="absolute right-4 bottom-6" />}
    </motion.button>
  );
}
function LongPress({ onHold }: { onHold: () => void }) {
  const timer = useRef(0);
  function cancel() {
    clearTimeout(timer.current);
  }
  useEffect(() => cancel, []);
  return (
    <span
      className="absolute inset-0 z-10 touch-pan-y"
      onPointerDown={() => {
        cancel();
        timer.current = window.setTimeout(onHold, 550);
      }}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onPointerUp={cancel}
    />
  );
}
export function Hub() {
  const r = useRaina(),
    [q, setQ] = useState(""),
    [listening, listen] = useState(false);
  const items = shortcuts
    .filter((t) => t.name.toLowerCase().includes(q.toLowerCase()))
    .sort(
      (a, b) => Number(b.name === r.pinTool) - Number(a.name === r.pinTool),
    );
  function dictate() {
    const browser = window as unknown as Record<
      string,
      new () => {
        start: () => void;
        onresult: (e: { results: { transcript: string }[][] }) => void;
        onend: () => void;
        onerror: () => void;
      }
    >;
    const Api = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!Api) return r.toast("Voice search is unavailable in this browser.");
    const rec = new Api();
    rec.onresult = (e) => setQ(e.results[0][0].transcript);
    rec.onend = () => listen(false);
    rec.onerror = () => r.toast("Check your microphone permissions.");
    rec.start();
    listen(true);
  }
  return (
    <div className="flex flex-col min-h-0 flex-1 bg-[var(--side)]">
      <header className="flex items-center justify-between px-5 py-3">
        <div className="md:hidden">
          <MenuButton />
        </div>
        <Icon
          label="Back"
          icon={X}
          className="hidden! md:flex!"
          onClick={() => r.setHub(false)}
        />
        <span className="text-[var(--sub)] text-[15px]">Hold to pin</span>
        <Icon
          label="Settings"
          icon={Settings}
          className="size-[50px]! rounded-full! bg-[var(--paper)] border border-[var(--border)] shadow-sm"
          onClick={() => r.settingsOpen()}
        />
      </header>
      <label className="flex items-center bg-[var(--paper)] border border-[var(--border)] shadow-sm rounded-full min-h-14 px-2 my-2 mx-5 md:mx-auto md:w-lg">
        <Search size={23} className="mx-3" />
        <input
          aria-label="Search shortcuts"
          placeholder={listening ? "Listening…" : "Search"}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="text-center text-[17px] flex-1 min-w-0 outline-none!"
        />
        <Icon icon={Mic} label="Voice search" onClick={dictate} />
      </label>
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 p-5 max-w-4xl mx-auto md:py-20">
          {items.map((item, i) => (
            <Shortcut key={item.path} item={item} order={i} />
          ))}
          {!items.length && <p>No results</p>}
        </div>
      </div>
    </div>
  );
}
