import {
  Share,
  MessageCircleDashed,
  Ellipsis,
  EllipsisVertical,
  Flag,
  Settings,
  Moon,
  Sun,
  AudioLines,
  Phone,
  PanelLeft,
  Check,
  SquarePen,
} from "lucide-react";
import { useRaina } from "@/lib/store";
import { Icon, Popup } from "./UI";
import { ChatOptions } from "./Sidebar";
export function MenuButton() {
  const r = useRaina();
  return (
    <button
      aria-label="Toggle sidebar"
      className="flex size-[44px] items-center justify-center rounded-full border border-[var(--border)] bg-[var(--paper)] shadow-sm"
      onClick={() => r.setDrawer(true)}
    >
      <svg
        width="25"
        height="25"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <path d="M4 8h16M4 16h10" />
      </svg>
    </button>
  );
}
export default function TopBar() {
  const r = useRaina(),
    c = r.current;
  const title = (
    {
      library: "Library",
      images: "Images",
      sora: "Sora",
      projects: "Projects",
      project: "Projects",
      explore: "Explore Rainas",
    } as Record<string, string>
  )[r.page];
  const voice = () => r.voiceButton.current?.click();
  return (
    <header className="relative z-10 flex min-h-[72px] md:min-h-[70px] items-center justify-between gap-2 px-2 md:px-6">
      <div className="md:hidden">
        <MenuButton />
      </div>
      <div className="flex min-w-0 items-center gap-2 ">
        <Icon
          icon={PanelLeft}
          className={"hidden! md:flex! " + (!r.collapsed ? "lg:hidden!" : "")}
          label="Toggle sidebar"
          onClick={() =>
            innerWidth < 1024 ? r.setDrawer(true) : r.setCollapsed(!r.collapsed)
          }
        />
        {r.isHome || r.dot ? <Modes /> : <h2 className="truncate">{title}</h2>}
      </div>
      <div className="hidden md:flex items-center gap-2">
        <button className="pill" onClick={() => r.share(c)}>
          <Share size={16} />
          Share
        </button>
        {r.isHome && (
          <Icon
            label="Temporary Chat"
            icon={MessageCircleDashed}
            aria-pressed={!!r.temp}
            onClick={() => r.go(r.temp ? "new" : "temp", r.model)}
          />
        )}
        <Icon
          data-pop
          label="More options"
          icon={Ellipsis}
          onClick={(e) => r.toggle("more", e)}
        />
      </div>
      <div className="flex empty:invisible h-[44px] items-center rounded-full border border-[var(--border)] bg-[var(--paper)] shadow-sm md:hidden px-0.5">
        {r.isHome && !r.dot && (
          <Icon icon={AudioLines} label="Voice mode" onClick={voice} />
        )}
        {!r.dot && (
          <Icon
            data-pop
            label="More options"
            icon={EllipsisVertical}
            onClick={(e) => r.toggle("more", e)}
          />
        )}
      </div>
      {r.pop?.name === "more" && (
        <Popup right>
          <button
            onClick={() => {
              r.setPop(null);
              r.setHub(true);
            }}
          >
            Shortcuts
          </button>
          <button onClick={() => r.go("new", r.model)}>
            <SquarePen />
            New chat
          </button>
          {c && !r.temp ? (
            <ChatOptions chat={c} />
          ) : (
            <button onClick={() => r.share(c)}>
              <Share />
              Share
            </button>
          )}
          {r.isHome && (
            <button onClick={() => r.go(r.temp ? "new" : "temp", r.model)}>
              <MessageCircleDashed />
              Temporary chat{r.temp && <Check />}
            </button>
          )}
          <button onClick={() => r.show("Report", c?.id)}>
            <Flag />
            Report
          </button>
          <button
            onClick={() => {
              r.prefs({
                theme: r.settings.theme === "Dark" ? "White" : "Dark",
              });
              r.setPop(null);
            }}
          >
            {r.settings.theme === "Dark" ? <Sun /> : <Moon />}
            {r.settings.theme === "Dark" ? "Light" : "Dark"} mode
          </button>
          <button onClick={() => r.settingsOpen()}>
            <Settings />
            Settings
          </button>
        </Popup>
      )}
    </header>
  );
}

export function Modes() {
  const r = useRaina();
  return (
    <div className="flex bg-[var(--soft)] p-1 rounded-full text-xs font-semibold">
      {["Raina Chat", "AETHER"].map((n, i) => (
        <button
          key={n}
          aria-pressed={!!i === r.dot}
          onClick={() => (i ? r.openDot() : r.returnHome())}
          className={
            "px-2 md:px-4 min-h-9 whitespace-nowrap rounded-full transition-colors " +
            (!!i === r.dot ? "bg-[#0466C8] text-white" : "")
          }
        >
          {n}
        </button>
      ))}
    </div>
  );
}
