import { useState, useEffect, useRef } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Flag,
  CircleHelp,
  BookOpen,
  Lock,
  FileText,
  Info,
} from "lucide-react";
import { useRaina } from "@/lib/store";
import { Switch } from "./UI";
import { effortNames } from "@/lib/data";
import { getFile, putReference, forget } from "@/lib/files";
import pkg from "../package.json";

export function General({ go }: { go: (name: string) => void }) {
  const {
      data: { settings: s },
      prefs,
    } = useRaina(),
    [menu, set] = useState("");
  function select(
    label: string,
    value: string,
    choices: string[],
    pick: (v: string) => void,
    multi = false,
  ) {
    const active = menu === label;
    return (
      <div className="relative">
        <button
          className="setting-line"
          aria-expanded={active}
          onClick={() => set(active ? "" : label)}
        >
          <span>
            {label}
            {multi && <small className="block mt-1">{value}</small>}
          </span>
          <span className="flex items-center text-[var(--sub)] gap-1">
            {!multi && value}
            <ChevronDown size={16} />
          </span>
        </button>
        {active && (
          <>
            <button
              aria-label="Dismiss"
              className="fixed inset-0 z-10"
              onClick={() => set("")}
            />
            <div className="choice-list">
              {choices.map((v) => (
                <button
                  key={v}
                  onClick={() => {
                    pick(v);
                    if (!multi || v === "Use default") set("");
                  }}
                >
                  {v}
                  {(multi
                    ? s.efforts.includes(v) ||
                      (!s.efforts.length && v === "Use default")
                    : v === value) && <Check size={20} />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }
  function toggle(
    title: string,
    key: "web" | "higher" | "space" | "predictions" | "suggestions",
  ) {
    return (
      <div className="setting-line">
        {title}
        <Switch
          label={title}
          on={s[key]}
          click={() => prefs({ [key]: !s[key] })}
        />
      </div>
    );
  }
  return (
    <div className="general space-y-6">
      {select(
        "Start screen",
        s.start,
        ["Home", "Last used", "Chat", "OPK", "AETHER"],
        (start) => prefs({ start }),
      )}
      {select(
        "Appearance",
        s.theme === "White" ? "Light" : s.theme,
        ["System", "Light", "Dark"],
        (theme) => prefs({ theme: theme === "Light" ? "White" : theme }),
      )}
      <label className="block">
        <span className="ml-5 text-sm text-[var(--sub)]">Nickname</span>
        <input
          className="setting-line mt-1 rounded-full! px-5!"
          maxLength={60}
          placeholder="Choose nickname"
          value={s.nickname}
          onChange={(e) => prefs({ nickname: e.target.value })}
        />
      </label>
      {select(
        "App language",
        s.language,
        ["System default", "English", "French", "Twi"],
        (language) => prefs({ language }),
      )}
      <div>
        <button className="setting-line" onClick={() => go("Reference photos")}>
          Reference photos{" "}
          <span className="flex items-center text-[var(--sub)]">
            Manage <ChevronRight size={17} />
          </span>
        </button>
        <p>Keep a face or full-length photo on this device for image edits.</p>
      </div>
      <div>
        <h3 className="text-sm text-[var(--sub)] mb-2 ml-5">Intelligence</h3>
        {select(
          "Available reasoning efforts",
          s.efforts.length ? s.efforts.join(", ") : "Use default",
          [
            "Use default",
            "Instant",
            "Light",
            "Low",
            "Medium",
            "High",
            "Extra high",
            "Max",
            "Ultra",
            "Persistent",
          ],
          (v) => {
            const efforts =
              v === "Use default"
                ? []
                : [
                    "Instant",
                    "Light",
                    "Low",
                    "Medium",
                    "High",
                    "Extra high",
                    "Max",
                    "Ultra",
                    "Persistent",
                  ].filter((n) =>
                    n === v ? !s.efforts.includes(n) : s.efforts.includes(n),
                  );
            prefs({
              efforts,
              effort: !efforts.length
                ? 2
                : efforts.includes(effortNames[s.effort])
                  ? s.effort
                  : effortNames.indexOf(efforts[0]),
            });
          },
          true,
        )}
      </div>
      {select("Visual answers", s.visual, ["Default", "Simple"], (visual) =>
        prefs({ visual }),
      )}
      <div>
        {toggle("Show predictions", "predictions")}
        <p>
          Press Space to accept a suggested follow-up when the message box is
          empty.
        </p>
      </div>
      {toggle("Homepage suggestions", "suggestions")}
      <div className="group-lines">
        {toggle("Web search", "web")}
        {toggle("Higher Intelligence", "higher")}
        {toggle("Space search", "space")}
      </div>
    </div>
  );
}
const slots = ["Face photo", "Full-length photo"];
export function References() {
  const [slot, choose] = useState(0),
    [urls, set] = useState<string[]>([]),
    [version, refresh] = useState(0),
    [error, fail] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let active = true;
    const list: string[] = [];
    Promise.all(slots.map((_, i) => getFile("reference-" + i)))
      .then((files) => {
        if (active) {
          for (const file of files)
            list.push(file ? URL.createObjectURL(file) : "");
          set(list);
        }
      })
      .catch(() => fail("Photo storage unavailable."));
    return () => {
      active = false;
      list.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [version]);
  async function save(file?: File) {
    if (!file) return;
    try {
      await putReference(slot, file);
      refresh((n) => n + 1);
      dialog.current?.close();
    } catch {
      fail("Choose a valid image under 25 MB.");
    }
  }
  return (
    <div className="general">
      <p>
        These photos stay on this device. In image mode, ask to edit “my face
        photo” or “my full-length photo”.
      </p>
      <div className="group-lines mt-4">
        {slots.map((n, i) => (
          <button
            key={n}
            className="setting-line"
            onClick={() => {
              choose(i);
              fail("");
              dialog.current?.showModal();
            }}
          >
            <span>
              {n}
              <small className="block">
                {i ? "Clear and fully in frame" : "Clear and front-facing"}
              </small>
            </span>
            {urls[i] ? (
              <img
                className="rounded-xl size-12 object-cover"
                src={urls[i]}
                alt={n}
              />
            ) : (
              <span>Add ›</span>
            )}
          </button>
        ))}
      </div>
      <p>Use clear, recent photos taken in good light.</p>
      <dialog ref={dialog} className="photo-dialog">
        <h2 className="text-xl">Add a reference photo</h2>
        <p>
          {slot
            ? "Choose a clear, full-length photo."
            : "Choose a clear, front-facing photo of yourself."}
        </p>
        {["Choose photo", slot ? "Take a photo" : "Take a selfie"].map(
          (n, i) => (
            <label
              key={n}
              className="block relative text-center py-3 rounded-full bg-[var(--ink)] text-[var(--paper)] font-semibold mt-2"
            >
              {n}
              <input
                className="absolute inset-0 opacity-0 cursor-pointer size-full!"
                type="file"
                accept="image/*"
                capture={i ? (slot ? "environment" : "user") : undefined}
                onChange={(e) => {
                  save(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          ),
        )}
        {error && <p role="alert">{error}</p>}
        {urls[slot] && (
          <button
            className="w-full h-11 text-red-600"
            onClick={() => {
              forget("reference-" + slot);
              refresh((n) => n + 1);
              dialog.current?.close();
            }}
          >
            Remove photo
          </button>
        )}
        <button
          className="w-full h-11 mt-2"
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </button>
      </dialog>
    </div>
  );
}
export function HelpMenu({ go }: { go: (name: string) => void }) {
  const [open, set] = useState(false),
    r = useRaina();
  return (
    <>
      <button
        className="size-12 rounded-full grid place-items-center shadow-sm"
        aria-label="Help"
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        <Info />
      </button>
      {open && (
        <>
          <button
            className="fixed inset-0 h-dvh w-screen"
            aria-label="Dismiss"
            onClick={() => set(false)}
          />
          <div className="choice-list w-64! right-5!">
            {(
              [
                "Report app issue",
                "Help center",
                "Terms of use",
                "Privacy policy",
                "Licenses",
                "Raina Chat",
              ] as const
            ).map((name, i) => {
              const Icon = [Flag, CircleHelp, FileText, Lock, BookOpen, Info][
                i
              ];
              return (
                <button
                  className="justify-start! gap-3"
                  key={name}
                  onClick={() => {
                    set(false);
                    if (i < 2) r.show(i ? "Help & FAQ" : "Report");
                    else go(name);
                  }}
                >
                  <Icon size={20} />
                  <span>
                    {name}
                    {i === 5 && <small className="block">{pkg.version}</small>}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
