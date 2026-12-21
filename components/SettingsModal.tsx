import { General, References, HelpMenu } from "./General";
import { logout } from "@/app/login/actions";
import licenses from "@/lib/licenses.json";
import pkg from "../package.json";
import { useState, useEffect, useRef, ReactNode } from "react";
import { motion } from "motion/react";
import {
  Info,
  Search,
  ChevronRight,
  RefreshCw,
  Crown,
  SlidersHorizontal,
  Settings,
  Activity,
  Bell,
  AudioLines,
  ShieldCheck,
  Lock,
  Terminal,
  HardDrive,
  Shield,
  Archive,
  FolderLock,
  ShieldEllipsis,
  UserRound,
  Link2,
  Blocks,
  X,
  LucideIcon,
} from "lucide-react";
import { useRaina } from "@/lib/store";
import { Existing } from "./Existing";
import { Switch } from "./UI";
import { clearFiles } from "@/lib/files";
type Item = [string, LucideIcon?, string?, string?];
const sections: Item[][] = [
  [
    ["Account", UserRound],
    ["Switch account", RefreshCw],
    ["Upgrade to Raina Pro", Crown, "Plan"],
  ],
  [
    [
      "Customize Raina",
      SlidersHorizontal,
      "Personalization",
      "Personality, memory, plugins and more",
    ],
  ],
  [
    ["General", Settings],
    ["Usage and limits", Activity],
    ["Notifications", Bell],
    ["Voice", AudioLines],
    ["Safety", ShieldCheck],
    ["Security and login", Lock, "Security"],
    ["OPK Developer", Terminal],
    ["Storage", HardDrive],
    ["Privacy center", Shield],
    ["History and data", Archive],
  ],
  [
    ["Connectors", Link2],
    ["Plugins", Blocks],
  ],
];
function Group({
  title,
  note,
  children,
}: {
  title?: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-8">
      {title && (
        <div className="mx-5 mb-2 text-[var(--sub)] font-medium">{title}</div>
      )}
      <div className="rounded-[28px] overflow-hidden border border-[var(--border)] divide-y divide-[var(--border)] bg-[var(--paper)]">
        {children}
      </div>
      {note && (
        <p className="mx-5 mt-3 text-[15px] leading-relaxed text-[var(--sub)]">
          {note}
        </p>
      )}
    </section>
  );
}
const line = "flex items-center w-full text-left gap-3 min-h-14 px-4 py-3";
const circle =
  "grid place-items-center rounded-full size-12 border border-[var(--border)] bg-[var(--paper)] shadow-sm hover:opacity-70";
export default function SettingsModal() {
  const r = useRaina(),
    { tab: t, setTab, prefs, settings: s, data } = r;
  const [q, search] = useState(""),
    [history, stack] = [r.settingsPath, r.setSettingsPath] as const,
    [storage, setStorage] = useState(false),
    [quota, setQuota] = useState(0),
    [error, fail] = useState("");
  const edge = useRef<number[] | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => r.setModal(null);
  function go(n: string) {
    if (n === "Usage and limits") return r.show(n);
    stack([...history, t]);
    setTab(n);
    fail("");
  }
  function back() {
    const dismiss = ref.current?.querySelector<HTMLButtonElement>(
      'button[aria-label="Dismiss"]',
    );
    if (dismiss) {
      dismiss.click();
      return;
    }
    if (storage) return setStorage(false);
    if (!history.length) return close();
    setTab(history.at(-1)!);
    stack(history.slice(0, -1));
    fail("");
  }
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    navigator.storage
      ?.estimate?.()
      .then((x) => setQuota(x.quota || 0))
      .catch(() => {});
    return () => el.close();
  }, []);
  useEffect(() => {
    const h = () => back();
    window.addEventListener("raina-back", h);
    return () => window.removeEventListener("raina-back", h);
  });
  const files = [
    ...new Map(
      [
        ...data.imports,
        ...data.projects.flatMap((p) => p.files),
        ...data.chats.flatMap((c) => c.messages.flatMap((m) => m.files || [])),
      ].map((f) => [f.id, f]),
    ).values(),
  ];
  const used = files.reduce((n, f) => n + f.size, 0);
  const size = (n: number) =>
    n >= 1073741824
      ? (n / 1073741824).toFixed(1) + " GB"
      : n >= 1048576
        ? (n / 1048576).toFixed(1) + " MB"
        : Math.ceil(n / 1024) + " KB";
  const row = (
    name: string,
    click?: () => void,
    value = "",
    desc = "",
    I?: LucideIcon,
    color = "",
  ) => (
    <button
      key={name}
      disabled={!click}
      onClick={click}
      className={line + " enabled:hover:bg-[var(--soft)] " + color}
    >
      {name === "Account" ? (
        <span className="rounded-full size-7 grid place-items-center bg-amber-500 text-white text-xs">
          {s.nickname
            .split(" ")
            .map((a) => a[0])
            .join("")
            .slice(0, 2)}
        </span>
      ) : (
        I && <I size={22} className="shrink-0" />
      )}
      <span className="flex-1">
        {name}
        {desc && (
          <span className="block text-[15px] mt-1 text-[var(--sub)]">
            {desc}
          </span>
        )}
      </span>
      {value && (
        <span className="max-w-[47%] truncate text-[var(--sub)]">{value}</span>
      )}
      {click && <ChevronRight className="text-[var(--sub)]" size={17} />}
    </button>
  );
  function toggle(
    name: string,
    key:
      | "training"
      | "network"
      | "cloud"
      | "audio"
      | "video"
      | "readAloud"
      | "alerts"
      | "memory",
  ) {
    return (
      <div className={line + " justify-between"}>
        {name}
        <Switch
          label={name}
          on={s[key]}
          click={async () => {
            if (
              key === "alerts" &&
              !s.alerts &&
              (!("Notification" in window) ||
                (await Notification.requestPermission()) !== "granted")
            )
              return fail(
                "Notifications unavailable. Check browser permissions.",
              );
            prefs({
              [key]: !s[key],
              ...(key === "training" && s.training
                ? { audio: false, video: false }
                : {}),
            });
          }}
        />
      </div>
    );
  }
  const security =
    "This local workspace has no identity provider. Account sign-in and verification require a connected authentication service.";
  const controls = (
    <Group>
      {toggle("Network access", "network")}
      {toggle("Memory", "memory")}
    </Group>
  );
  const root = t === "Settings";
  return (
    <dialog
      ref={ref}
      aria-label="Settings"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className="w-full! max-w-[620px]! h-full! max-h-full! rounded-none! border-none! md:max-h-[88dvh]! md:rounded-[32px]! overflow-hidden! bg-[var(--paper)] text-[var(--ink)]"
    >
      <div className="relative h-full p-0! tracking-[-.018em] text-[16px] max-md:text-[17px]">
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-5 pt-[max(16px,env(safe-area-inset-top))] bg-[color-mix(in_srgb,var(--paper)_84%,transparent)] backdrop-blur-md">
          <button
            className={
              history.length
                ? "sr-only focus:not-sr-only md:not-sr-only"
                : circle
            }
            aria-label={history.length ? "Back" : "Close"}
            onClick={back}
          >
            {history.length ? "Back" : <X />}
          </button>
          <strong className="font-semibold">
            {t === "Privacy center" ? "" : t}
          </strong>
          {root ? (
            <HelpMenu go={go} />
          ) : history.length ? (
            <button className={circle} aria-label="Close" onClick={close}>
              <X />
            </button>
          ) : (
            <span className="w-12" />
          )}
        </div>
        <motion.div
          key={t}
          onTouchStart={(e) => {
            const point = e.touches[0];
            edge.current =
              point.clientX < 40 &&
              !(e.target as Element).closest("[data-swipe],input")
                ? [point.clientX, point.clientY]
                : null;
          }}
          onTouchEnd={(e) => {
            const start = edge.current;
            edge.current = null;
            const point = e.changedTouches[0];
            if (
              start &&
              point.clientX - start[0] > 76 &&
              Math.abs(point.clientY - start[1]) < 50
            )
              back();
          }}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.18 }}
          className="h-full overflow-y-auto overscroll-contain px-5 pt-[max(104px,calc(env(safe-area-inset-top)+88px))] pb-28"
        >
          {root && (
            <div className="mb-5">
              <label className="flex gap-3 items-center bg-[var(--paper)] shadow-sm rounded-full px-4 h-14 border border-[var(--border)]">
                <Search size={21} />
                <input
                  type="search"
                  className="min-w-0 flex-1"
                  placeholder="Search settings"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            </div>
          )}
          {root &&
            sections.map((items, i) => {
              const list = items.filter((a) =>
                a.join(" ").toLowerCase().includes(q.toLowerCase().trim()),
              );
              return (
                !!list.length && (
                  <Group key={i}>
                    {list.map(([name, I, path, desc]) =>
                      row(
                        name,
                        () =>
                          name === "Storage"
                            ? setStorage(true)
                            : go(path || name),
                        name === "Account" ? s.nickname : "",
                        desc,
                        I,
                        name.startsWith("Upgrade") ? "text-[#0466C8]" : "",
                      ),
                    )}
                  </Group>
                )
              );
            })}
          {root &&
            !sections
              .flat()
              .some((a) =>
                a.join(" ").toLowerCase().includes(q.toLowerCase().trim()),
              ) && <p>No matching settings</p>}
          {t === "General" && <General go={go} />}
          {t === "Reference photos" && <References />}
          {t === "Licenses" &&
            licenses.map(([name, license, body]) => (
              <details
                className="py-3 border-b border-[var(--border)]"
                key={name}
              >
                <summary>
                  {name} · {license}
                </summary>
                <pre className="whitespace-pre-wrap text-xs">{body}</pre>
              </details>
            ))}
          {t === "Raina Chat" && <p>Raina Chat · Version {pkg.version}</p>}
          {t === "Terms of use" && (
            <p>Terms of use have not been published for this build.</p>
          )}
          {t === "Privacy policy" && (
            <div className="space-y-5">
              <p>
                Chats and reference photos are saved in this browser. Temporary
                conversations stay out of chat history. Connected services can
                receive requests when you use them.
              </p>
              <button
                className="setting-line"
                onClick={() => go("Privacy center")}
              >
                Privacy center ›
              </button>
            </div>
          )}
          {!root && <Existing />}
          {t === "Personalization" && (
            <Group>
              {row("Plugins", () => go("Plugins"))}
              {row("Connectors", () => go("Connectors"))}
            </Group>
          )}
          {t === "Account" && (
            <Group>
              {row("Edit profile", () => go("Personalization"), s.nickname)}
              {row("Plan", () => go("Plan"), "Plus")}
              {row("Log out", () => {
                close();
                if (process.env.NEXT_PUBLIC_OFFLINE_APP)
                  r.patch({ loggedOut: true });
                else void logout();
              })}
            </Group>
          )}
          {t === "Switch account" && (
            <Group note="One local profile is available in this browser.">
              {row(s.nickname, () => go("Account"), "Current")}
            </Group>
          )}
          {t === "Notifications" && (
            <Group note="Notify me when a response finishes while this tab is in the background.">
              {toggle("Reply notifications", "alerts")}
            </Group>
          )}
          {t === "Voice" && (
            <Group>
              {toggle("Read replies aloud", "readAloud")}
              {row("Response language", () => go("General"), s.language)}
            </Group>
          )}
          {t === "Safety" && (
            <Group>
              {row("Security and login", () => go("Security"))}
              {row("Privacy center", () => go("Privacy center"))}
              {row("Local reports", undefined, String(data.reports.length))}
            </Group>
          )}
          {t === "Security" && (
            <>
              <Group title="Security recommendations">
                {row("Add a passkey", undefined, "Unavailable", security)}
                {row(
                  "Review where you’re logged in",
                  () => go("Active sessions"),
                  "",
                  "Review your local session",
                )}
              </Group>
              <Group title="Log in">
                {row("Security keys & passkeys", undefined, "Unavailable")}
              </Group>
              <Group title="Locked chats">
                {row("Account PIN", undefined, "Unavailable")}
              </Group>
              <Group title="Multi-factor authentication">
                {row("Authenticator app", undefined, "Unavailable")}
              </Group>
              <Group title="Sessions">
                {row(
                  "Active sessions",
                  () => go("Active sessions"),
                  "This browser",
                )}
                {row("Require device unlock", undefined, "Unavailable")}
              </Group>
              <Group>
                {row("Security history", undefined, "No server log")}
              </Group>
              <Group title="Advanced security">
                {row("Advanced account security", undefined, "Unavailable")}
                {row("Lockdown mode", () => go("Lockdown mode"))}
              </Group>
            </>
          )}
          {t === "Lockdown mode" && (
            <Group note="Stops new assistant endpoint requests and web lookups, and disables conversation memory. Voice services are separate.">
              {row("Disable network access and memory", () => {
                prefs({ network: false, memory: false });
                back();
              })}
            </Group>
          )}
          {t === "Active sessions" && (
            <Group note="Signing out hides the workspace on this browser. Local files remain on the device.">
              {row("Log out of this browser", () => {
                close();
                if (process.env.NEXT_PUBLIC_OFFLINE_APP)
                  r.patch({ loggedOut: true });
                else void logout();
              })}
            </Group>
          )}
          {t === "OPK Developer" && (
            <>
              <Group
                title="Connections"
                note="OPK uses the assistant endpoint in General when network access is enabled."
              >
                {toggle("Cloud", "cloud")}
                {row(
                  "Add connection",
                  () => go("General"),
                  s.endpoint ? "Configured" : "",
                )}
              </Group>
              <Group>
                {row(
                  "Manage cloud environments",
                  () => go("General"),
                  "",
                  "",
                  Settings,
                )}
              </Group>
              {(["threads", "follow"] as const).map((k) => (
                <Group
                  key={k}
                  title={k === "threads" ? "Behavior" : "Composer"}
                >
                  <label className={line + " justify-between"}>
                    {k === "threads"
                      ? "OPK threads in sidebar"
                      : "Follow-up behavior"}
                    <select
                      value={s[k]}
                      className="max-w-[45%] text-[var(--sub)]"
                      onChange={(e) => prefs({ [k]: e.target.value })}
                    >
                      {(k === "threads"
                        ? ["Show all", "Pinned", "Hide"]
                        : ["Steer", "Independent"]
                      ).map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </label>
                </Group>
              ))}
              <Group>
                {row("Open OPK Developer", () => {
                  close();
                  r.setHub(false);
                  r.selectModel(1);
                })}
              </Group>
            </>
          )}
          {t === "Privacy center" && (
            <>
              <ShieldEllipsis size={48} color="#0466C8" />
              <h1 className="text-[29px]! mt-4 mb-3">Privacy center</h1>
              <p className="text-[var(--sub)] mb-7">
                Clear answers about privacy. Simple ways to stay in control.
              </p>
              <Group title="Explore your options">
                {row("Personalized chats & ads", () => go("Personalization"))}
                {row("Chat privacy", () => go("Chat privacy"))}
                {row("Data use & access", () => go("History and data"))}
              </Group>
              <b>Our approach to privacy</b>
              <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 py-5">
                {[
                  "Your chats are saved in this browser.",
                  "Your configured endpoint receives messages and text attachments.",
                  "Temporary chats stay out of history.",
                ].map((a) => (
                  <div
                    key={a}
                    className="snap-start min-w-[80%] min-h-44 border border-[var(--border)] rounded-3xl p-5"
                  >
                    <FolderLock className="mb-5 text-cyan-700" />
                    {a}
                  </div>
                ))}
              </div>
              <Group title="Learn and act">
                {row("Export Data", r.exportData)}
              </Group>
            </>
          )}
          {t === "Chat privacy" && controls}
          {t === "History and data" && (
            <>
              <Group note="These are local consent preferences. Raina does not upload training data or recordings. External services have their own policies.">
                {toggle("Improve the model for everyone", "training")}
              </Group>
              <Group>
                {row(
                  "Export Data",
                  r.exportData,
                  "",
                  "",
                  undefined,
                  "text-cyan-700",
                )}
              </Group>
              <Group>
                {row(
                  "Delete local Raina profile",
                  async () => {
                    if (
                      !confirm(
                        "Permanently remove all local chats, profile and files?",
                      )
                    )
                      return;
                    try {
                      await clearFiles();
                      for (const k of [
                        "raina.workspace.v1",
                        "raina.model",
                        "raina.shortcut",
                        "raina.collapsed",
                        "opk.v1",
                      ])
                        localStorage.removeItem(k);
                      location.reload();
                    } catch {
                      fail("Could not remove all local data.");
                    }
                  },
                  "",
                  "",
                  undefined,
                  "text-red-600",
                )}
              </Group>
              <Group title="Voice">
                <fieldset
                  disabled={!s.training}
                  className="disabled:opacity-50"
                >
                  {toggle("Include your audio recordings", "audio")}
                  {toggle("Include your video recordings", "video")}
                </fieldset>
              </Group>
              <Group
                title="Assistant and research"
                note="Allow new assistant requests and web research to use the internet."
              >
                {toggle("Network access", "network")}
              </Group>
              <Group title="Apps with access">
                {row("No apps have access to your contact information.")}
              </Group>
              <Group title="Chat history">
                {row("View archived chats", () => go("Data Controls"))}
                {row("Archive chat history", () => {
                  if (confirm("Archive all chats?")) {
                    r.patch({
                      chats: data.chats.map((c) => ({ ...c, archived: true })),
                    });
                    go("Data Controls");
                  }
                })}
                {row(
                  "Clear chat history",
                  () => r.show("Delete all chats"),
                  "",
                  "",
                  undefined,
                  "text-red-600",
                )}
              </Group>
            </>
          )}
          {["Files", "Images"].includes(t) && (
            <Group title={t}>
              {files
                .filter((f) => f.mime.startsWith("image/") === (t === "Images"))
                .map((f) =>
                  row(
                    f.name,
                    () => r.setModal({ name: "File details", file: f }),
                    size(f.size),
                  ),
                )}
              {!files.some(
                (f) => f.mime.startsWith("image/") === (t === "Images"),
              ) && row("Nothing saved yet")}
            </Group>
          )}
          {error && <p role="alert">{error}</p>}
        </motion.div>
        {storage && (
          <div
            className="absolute inset-0 z-20 bg-black/45 pt-7"
            onClick={() => setStorage(false)}
          >
            <motion.div
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.8 }}
              onDragEnd={(_, i) => {
                if (i.offset.y > 80 || i.velocity.y > 450) setStorage(false);
              }}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[var(--paper)] rounded-t-[36px] px-5 pt-3 h-full"
            >
              <button
                aria-label="Dismiss storage"
                onClick={() => setStorage(false)}
                className="block mx-auto h-6 w-12"
              >
                <span className="block bg-[var(--border)] h-1 rounded-full" />
              </button>
              <h2 className="text-center my-5">Storage</h2>
              <b>
                {size(used)} {quota ? "of " + size(quota) : ""} used by
                attachments
              </b>
              <progress
                className="block w-full my-5 accent-current"
                max={quota || used || 1}
                value={used}
              />
              <Group>
                {["Files", "Images"].map((n) =>
                  row(
                    n,
                    () => {
                      setStorage(false);
                      go(n);
                    },
                    size(
                      files
                        .filter(
                          (f) =>
                            f.mime.startsWith("image/") === (n === "Images"),
                        )
                        .reduce((a, f) => a + f.size, 0),
                    ),
                  ),
                )}
              </Group>
            </motion.div>
          </div>
        )}
      </div>
    </dialog>
  );
}
