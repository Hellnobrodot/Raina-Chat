import { useState } from "react";
import { motion } from "motion/react";
import { Plus, Check, Search } from "lucide-react";
import { useRaina } from "@/lib/store";
import { plugins } from "@/lib/data";
import { Surface } from "./Surface";
const apps = [
  ["Google Drive", "Docs, Sheets and Slides", "google-drive-2020"],
  ["Gmail", "Email exports", "google-gmail-2020"],
  ["Google Calendar", "Calendar events", "google-calendar-2020"],
  ["Outlook", "Inbox exports", "file-type-outlook"],
  ["GitHub", "Code and repositories", "github-icon"],
  ["Notion", "Notes and pages", "notion-icon"],
  ["Slack", "Channel exports", "slack-icon"],
  ["YouTube", "Video transcripts", "youtube-icon"],
  ["Dropbox", "Files and folders", "dropbox"],
  ["OneDrive", "Cloud documents", "microsoft-onedrive"],
  ["Figma", "Design assets", "figma"],
];
const tile = "relative isolate min-w-0 flex flex-col gap-2 p-4 text-left";
export default function Connectors({ tools = false }: { tools?: boolean }) {
  const { data, patch, saveImport, tool } = useRaina(),
    [query, set] = useState(""),
    [manage, open] = useState("");
  const matches = (s: string) =>
    s.toLowerCase().includes(query.trim().toLowerCase());
  const list = apps.filter(([n, d]) => matches(n + " " + d)),
    built = tools ? plugins.filter((p) => matches(p.name)) : [];
  return (
    <div>
      <div className="sticky top-[86px] z-10 bg-[var(--paper)] pb-3">
        <div className="flex gap-2 items-center px-4 rounded-full bg-[var(--soft)]">
          <Search size={19} />
          <input
            className="border-none! bg-transparent! flex-1 min-w-0 h-12"
            placeholder="Search plugins"
            type="search"
            value={query}
            onChange={(e) => set(e.target.value)}
          />
        </div>
      </div>
      <p className="text-sm text-[var(--sub)] mb-4">
        Import exported files from your device. Accounts stay separate.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {list.map(([name, desc, logo], i) => {
          const active = !!data.connections[name];
          return (
            <motion.div
              layout
              key={name}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 6) * 0.035 }}
              className={tile}
            >
              <Surface radius={i % 3 === 0 ? 34 : 23} />
              <motion.button
                whileTap={{ scale: 0.93 }}
                whileHover={{ y: -2 }}
                className="text-left flex flex-col gap-2 flex-1"
                aria-expanded={manage === name}
                onClick={() => {
                  if (!active)
                    patch({
                      connections: { ...data.connections, [name]: Date.now() },
                    });
                  open(manage === name ? "" : name);
                }}
              >
                <span className="flex items-center justify-between w-full">
                  <img
                    src={"/providers/" + logo + ".svg"}
                    alt=""
                    className="size-11 object-contain bg-white p-1.5 rounded-xl"
                  />
                  {active ? (
                    <Check color="#0466C8" />
                  ) : (
                    <Plus color="#0466C8" />
                  )}
                </span>
                <strong className="text-[15px] font-semibold">{name}</strong>
                <span className="text-[13px] text-[var(--sub)]">
                  {active ? "Local imports enabled" : desc}
                </span>
              </motion.button>
              {manage === name && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col text-sm"
                >
                  <label className="cursor-pointer rounded-full bg-[#0466C8] text-white p-3 text-center">
                    Import files
                    <input
                      hidden
                      type="file"
                      multiple
                      onChange={(e) => {
                        if (e.target.files) saveImport(e.target.files, name);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    className="min-h-11"
                    onClick={() => {
                      const next = { ...data.connections };
                      delete next[name];
                      patch({ connections: next });
                      open("");
                    }}
                  >
                    Disconnect
                  </button>
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>
      {!!built.length && <h2 className="my-5">Chat tools</h2>}
      <div className="grid grid-cols-2 gap-3">
        {built.map(({ name, chip, icon: I }) => {
          const on = data.tools.includes(chip);
          return (
            <motion.button
              key={chip}
              role="switch"
              aria-checked={on}
              whileTap={{ scale: 0.94 }}
              onClick={() => tool(chip)}
              className={tile + " text-[15px] font-medium"}
            >
              <Surface />
              <span className="flex justify-between w-full text-[#0466C8]">
                <I />
                {on ? <Check /> : <Plus />}
              </span>
              {name}
            </motion.button>
          );
        })}
      </div>
      {!built.length && !list.length && <p>No matching plugins</p>}
    </div>
  );
}
export function Plugins() {
  return <Connectors tools />;
}
