import { InstallButton } from "./Install";
import { logout } from "@/app/login/actions";
import { useRaina } from "@/lib/store";
import { Logo, Icon, Popup, Rename } from "./UI";
import {
  MessagesSquare,
  LayoutGrid,
  Search,
  Settings,
  Ellipsis,
  Pin,
  Archive,
  Trash2,
  Share,
  PenLine,
  PinOff,
  CircleHelp,
  LogOut,
  Crown,
  X,
  ArchiveRestore,
} from "lucide-react";
import { Chat } from "@/lib/data";
export function ChatOptions({ chat: c }: { chat: Chat }) {
  const r = useRaina();
  return (
    <>
      <button
        onClick={() => {
          r.setEditing(c.id);
          r.setCollapsed(false);
          r.setDrawer(innerWidth < 1024);
          r.setPop(null);
        }}
      >
        <PenLine />
        Rename
      </button>
      <button
        onClick={() => {
          r.changeChat(c.id, { pinned: !c.pinned });
          r.setPop(null);
        }}
      >
        {c.pinned ? <PinOff /> : <Pin />}
        {c.pinned ? "Unpin" : "Pin"}
      </button>
      <button onClick={() => r.share(c)}>
        <Share />
        Share
      </button>
      <button onClick={() => r.archive(c)}>
        {c.archived ? <ArchiveRestore /> : <Archive />}
        {c.archived ? "Restore" : "Archive"}
      </button>
      <button onClick={() => r.show("Delete chat", c.id)}>
        <Trash2 />
        Delete
      </button>
    </>
  );
}
export function Avatar() {
  const { settings } = useRaina();
  return (
    <span className="avatar">
      {settings.nickname
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "R"}
    </span>
  );
}
import { useState, useEffect } from "react";
import {
  motion,
  AnimatePresence,
  useTransform,
  MotionValue,
  useMotionValueEvent,
} from "motion/react";
import {
  PanelLeft,
  SquarePen,
  Sun,
  Moon,
  Images,
  Compass,
  Folder,
  ChartNoAxesColumn,
  ChevronDown,
  Library,
} from "lucide-react";
import { tabs, useNavigation, spring } from "./Navigation";
function HistoryList({ mobile = false }: { mobile?: boolean }) {
  const r = useRaina(),
    { data, settings, query } = r;
  const list = data.chats
    .filter(
      (c) =>
        c.model !== 1 ||
        settings.threads === "Show all" ||
        query ||
        (settings.threads === "Pinned" && c.pinned),
    )
    .filter(
      (c) =>
        (settings.showArchived || !c.archived) &&
        [c.title, ...c.messages.map((m) => m.text)]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.updated - a.updated);
  const midnight = new Date().setHours(0, 0, 0, 0);
  const groups = [
    "Pinned",
    ...(mobile
      ? ["Recent"]
      : ["Recent", "Yesterday", "Previous 7 days", "Older"]),
  ];
  function group(c: Chat) {
    if (c.pinned) return 0;
    if (mobile || c.updated >= midnight) return 1;
    if (c.updated >= midnight - 86400000) return 2;
    return c.updated >= midnight - 7 * 86400000 ? 3 : 4;
  }
  const [hidden, setHidden] = useState<string[]>([]);
  return (
    <>
      {groups.map((title, i) => {
        const chats = list.filter((c) => group(c) === i);
        if (!chats.length) return null;
        const closed = hidden.includes(title) && !query;
        return (
          <section key={title} className="mt-5 first:mt-0">
            <button
              className="w-full flex items-center justify-between mb-1.5 px-2 h-8 text-[17px] text-[var(--ink)] md:text-[12px] md:text-[var(--sub)] font-medium"
              aria-expanded={!closed}
              onClick={() =>
                setHidden(
                  closed
                    ? hidden.filter((h) => h !== title)
                    : [...hidden, title],
                )
              }
            >
              {title}
              <ChevronDown
                size={14}
                className={
                  "max-md:hidden transition-transform " +
                  (closed ? "-rotate-90" : "")
                }
              />
            </button>
            {!closed &&
              chats.map((c) => (
                <div
                  key={c.id}
                  className={
                    "group relative rounded-xl min-w-0 hover:bg-[var(--soft)] " +
                    (r.current?.id === c.id ? "bg-[var(--soft)]" : "")
                  }
                >
                  {r.editing === c.id ? (
                    <Rename id={c.id} title={c.title} />
                  ) : (
                    <>
                      <button
                        onContextMenu={(e) => {
                          e.preventDefault();
                          r.toggle("recent", e, c.id);
                        }}
                        onClick={() => r.openChat(c)}
                        title={c.title}
                        className="flex w-full min-w-0 items-center text-left gap-2 h-[46px] text-[15px] md:text-[13.5px] px-2 pe-9 md:h-10 md:pe-2 md:group-hover:pe-9 tracking-[-.015em]"
                      >
                        {c.archived && <Archive size={15} />}
                        <span className="truncate">{c.title}</span>
                      </button>
                      <Icon
                        data-pop
                        label={"Options for " + c.title}
                        icon={Ellipsis}
                        onClick={(e) => r.toggle("recent", e, c.id)}
                        className="absolute top-1/2 -translate-y-1/2 right-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      />
                    </>
                  )}
                </div>
              ))}
          </section>
        );
      })}
      {!list.length && (
        <p className="text-[var(--sub)] p-3">
          {query ? "No matching chats" : "No recent chats"}
        </p>
      )}
    </>
  );
}
function HistoryPanel({ mobile = false }: { mobile?: boolean }) {
  const r = useRaina(),
    { query, settings } = r,
    { navigate } = useNavigation();
  const [searching, setSearching] = useState(!mobile || !!query);
  useEffect(() => {
    if (mobile && r.query) setSearching(true);
  }, [mobile, r.query]);
  return (
    <>
      {mobile && !searching ? (
        <div className="flex justify-between pt-[max(16px,env(safe-area-inset-top))] pe-1">
          <InstallButton />
          <div className="ml-auto flex">
            {" "}
            <Icon
              label="Search chats"
              icon={Search}
              onClick={() => setSearching(true)}
            />
            <Icon
              label="Close sidebar"
              icon={X}
              onClick={() => r.setDrawer(false)}
            />
          </div>
        </div>
      ) : (
        !mobile && (
          <>
            <div className="flex items-center h-[70px] justify-between px-2 shrink-0">
              <h2>Chats</h2>
              <Icon
                icon={PanelLeft}
                label="Collapse sidebar"
                onClick={() => r.setCollapsed(true)}
              />
            </div>
            <button
              className="flex shrink-0 items-center justify-center bg-[#0466C8] text-white rounded-full gap-2 h-11 text-[14px] font-medium hover:opacity-85"
              onClick={() => r.go("new", r.model)}
            >
              <SquarePen size={17} />
              New chat
            </button>
          </>
        )
      )}
      {searching && (
        <label className="mx-1 my-3 h-10 flex items-center gap-2.5 px-2 text-[var(--sub)] shrink-0 rounded-xl focus-within:bg-[var(--soft)]">
          {mobile ? (
            <Icon
              label="Back"
              icon={X}
              onClick={() => {
                setSearching(false);
                r.setQuery("");
              }}
            />
          ) : (
            <Search size={17} />
          )}
          <input
            type="search"
            autoFocus={mobile}
            ref={r.search}
            className="flex-1 min-w-0 outline-none! text-sm max-md:text-[17px]"
            placeholder="Search chats"
            aria-label="Search chats"
            value={query}
            onChange={(e) => r.setQuery(e.target.value)}
          />
          {!mobile && !query && <kbd className="text-xs">⌘ K</kbd>}
        </label>
      )}
      <div className="flex-1 touch-pan-y overflow-y-auto min-h-0 [scrollbar-width:none] pb-3">
        {(!mobile || !searching) && (
          <nav className="mb-5">
            {[
              { name: "Chats", icon: MessagesSquare },
              { name: "Projects", icon: Folder },
              { name: "More", icon: LayoutGrid },
            ].map(({ name, icon: I }, i) => (
              <button
                className="flex items-center gap-4 px-2 w-full h-[52px] md:h-10 font-normal text-[20px] md:text-sm tracking-tight"
                key={name}
                onClick={() => (i === 1 ? r.go("projects") : navigate(i))}
              >
                <I size={22} strokeWidth={1.7} />
                {name}
              </button>
            ))}
          </nav>
        )}
        {!mobile && <InstallButton />}
        <HistoryList mobile={mobile} />
      </div>
      {mobile ? (
        <div className="flex items-center justify-between shrink-0 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]">
          <button
            className="flex justify-center items-center h-[52px] px-6 gap-3 bg-[#0466C8] font-medium rounded-full text-white text-[17px]"
            onClick={() => r.go("new", r.model)}
          >
            <SquarePen size={23} />
            New
          </button>
          <div className="flex gap-3 px-1 items-center rounded-full h-[52px] bg-[var(--paper)]">
            <Icon
              label="Settings"
              icon={Settings}
              onClick={() => r.settingsOpen()}
            />
          </div>
        </div>
      ) : (
        <div className="flex items-center h-[76px] border-t border-[var(--border)] gap-2">
          <button
            data-pop
            className="flex flex-1 min-w-0 items-center gap-3 px-1 text-left"
            aria-label="Account menu"
            onClick={(e) => r.toggle("account", e)}
          >
            <Avatar />
            <span className="truncate font-medium">
              {settings.nickname || "Raina user"}
              <small>Plus</small>
            </span>
          </button>
          <Icon
            label="Settings"
            icon={Settings}
            onClick={() => r.settingsOpen()}
          />
        </div>
      )}
    </>
  );
}
export default function Sidebar({
  progress,
}: {
  progress: MotionValue<number>;
}) {
  const r = useRaina(),
    { navigate, index } = useNavigation(),
    { pop, settings, drawer } = r;
  const [visible, setVisible] = useState(false);
  useMotionValueEvent(progress, "change", (value) => setVisible(value > 0));
  const x = useTransform(progress, [0, 1], ["-100%", "0%"]);
  const opacity = useTransform(progress, [0, 0.55, 1], [0, 0.33, 1]);
  const blur = useTransform(
    progress,
    [0, 0.5, 1],
    ["blur(0px)", "blur(7px)", "blur(15px)"],
  );
  const veil = useTransform(progress, [0, 1], [0, 0.42]);
  const selected = r.data.chats.find((c) => c.id === pop?.id);
  const rail = [
    ["Library", Library, "library"],
    ["Projects", Folder, "projects"],
    ["Images", Images, "images"],
    ["Explore Rainas", Compass, "explore"],
  ] as const;
  return (
    <>
      <nav
        aria-label="Raina"
        className="hidden md:flex shrink-0 w-[68px] py-4 flex-col items-center gap-2 border-r border-[var(--border)] bg-[var(--paper)]"
      >
        <button
          className="mb-4 size-10 flex items-center justify-center"
          aria-label="Raina home"
          onClick={() => r.go()}
        >
          <Logo />
        </button>
        {tabs.map(({ icon: I, name }, i) => (
          <button
            title={name}
            aria-label={name}
            key={name}
            className={
              "flex items-center justify-center size-10 rounded-full " +
              ((r.isHome || r.hub) && index === i
                ? "bg-[#0466C8] text-white"
                : "hover:bg-[var(--soft)] text-[var(--sub)]")
            }
            onClick={() => navigate(i)}
          >
            <I size={22} weight={i === index ? "fill" : "regular"} />
          </button>
        ))}
        <hr className="w-6 my-2!" />
        {rail.map(([label, I, path]) => (
          <Icon
            icon={I}
            key={label}
            label={label}
            aria-pressed={r.page === path && !r.hub}
            className="size-10! text-[var(--sub)]"
            onClick={() => r.go(path)}
          />
        ))}
        <div className="flex-1" />
        <Icon
          icon={settings.theme === "Dark" ? Sun : Moon}
          label="Toggle theme"
          onClick={() =>
            r.prefs({ theme: settings.theme === "Dark" ? "White" : "Dark" })
          }
        />
        <button
          data-pop
          className="lg:hidden"
          aria-label="Account menu"
          onClick={(e) => r.toggle("account", e)}
        >
          <Avatar />
        </button>
        {r.collapsed && (
          <button
            data-pop
            className="hidden lg:flex"
            aria-label="Account menu"
            onClick={(e) => r.toggle("account", e)}
          >
            <Avatar />
          </button>
        )}
      </nav>
      <AnimatePresence initial={false}>
        {!r.collapsed && (
          <motion.aside
            aria-label="Chat history"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 252, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={spring}
            className="hidden lg:flex shrink-0 overflow-hidden bg-[var(--side)] border-r border-[var(--border)]"
          >
            <div className="flex flex-col w-[252px] shrink-0 px-4">
              <HistoryPanel />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      {(visible || drawer) && (
        <motion.div
          className="fixed inset-0 z-30 lg:hidden"
          style={{ backdropFilter: blur, WebkitBackdropFilter: blur }}
          inert={!drawer}
          onClick={() => r.setDrawer(false)}
        >
          <motion.div
            className="absolute inset-0 bg-[var(--paper)]"
            style={{ opacity: veil }}
          />
          <motion.aside
            role="dialog"
            aria-label="Sidebar"
            aria-modal="true"
            style={{ x, opacity }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col h-full w-full md:w-[350px] touch-pan-y px-5 drawer-glass"
          >
            <HistoryPanel mobile />
          </motion.aside>
        </motion.div>
      )}
      {pop?.name === "recent" && selected && (
        <Popup>
          <ChatOptions chat={selected} />
        </Popup>
      )}
      {pop?.name === "account" && (
        <Popup width={254} up>
          <div className="identity">
            <b>{settings.nickname || "Raina user"}</b>
            <p>{settings.email || "Local profile"}</p>
            <small>Raina Plus</small>
          </div>
          <button onClick={() => r.settingsOpen("Plan")}>
            <Crown />
            My Plan
          </button>
          <button onClick={() => r.show("Usage and limits")}>
            <ChartNoAxesColumn />
            Usage and limits
          </button>
          <button onClick={() => r.settingsOpen()}>
            <Settings />
            Settings
          </button>
          <button onClick={() => r.show("Help & FAQ")}>
            <CircleHelp />
            Help & FAQ
          </button>
          <button
            onClick={() => {
              r.go();
              if (process.env.NEXT_PUBLIC_OFFLINE_APP)
                r.patch({ loggedOut: true });
              else void logout();
            }}
          >
            <LogOut />
            Log Out
          </button>
        </Popup>
      )}
    </>
  );
}
