import { motion } from "motion/react";
import { useState, useEffect } from "react";
import { Copy, Share, Download, ArrowLeft, Info } from "lucide-react";
import { useRaina } from "@/lib/store";
import { date, download } from "@/lib/data";
import { getFile, readText, saveFile } from "@/lib/files";
import { artwork } from "@/lib/studio";
import { Dialog, Thumb } from "./UI";
import { ProjectForm } from "./Pages";
import { ModelRows } from "./ModelPicker";
import SettingsModal from "./SettingsModal";
export default function Modals() {
  const r = useRaina(),
    { name, id, text, file } = r.modal!,
    c = r.data.chats.find((c) => c.id === id);
  const [value, setValue] = useState(""),
    [filter, setFilter] = useState("contrast(1.25)"),
    [copied, setCopied] = useState(false);
  useEffect(() => {
    if (file) readText(file).then(setValue);
  }, [file]);
  const close = () => r.setModal(null);
  if (name === "Settings") return <SettingsModal />;
  if (name === "Usage and limits") return <Usage />;
  const deleting = name.startsWith("Delete");
  return (
    <Dialog title={name}>
      {name === "New project" && <ProjectForm />}
      {name === "Import files" && (
        <div className="stack">
          <h2>{id}</h2>
          <p>
            Choose an exported file from your device, or attach a previously
            imported copy. Your cloud account stays separate.
          </p>
          <label className="primary">
            Choose files
            <input
              type="file"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) r.attach(e.target.files, id);
                close();
              }}
            />
          </label>
          {r.data.imports
            .filter((f) => f.source === id)
            .map((f) => (
              <button
                key={f.id}
                className="pill"
                onClick={async () => {
                  const b = await getFile(f.id);
                  if (b)
                    r.attach([new File([b], f.name, { type: b.type })], id);
                  close();
                }}
              >
                {f.name}
              </button>
            ))}
          <button onClick={() => r.settingsOpen("Connectors")}>
            Manage connectors
          </button>
        </div>
      )}
      {name === "More models" && (
        <div className="modelList">
          <ModelRows />
          <button onClick={() => r.go("explore")}>Explore Rainas</button>
        </div>
      )}
      {(deleting || name === "Regenerate response") && (
        <div className="stack">
          <p>
            {deleting
              ? c
                ? "Permanently delete “" + c.title + "” and its attachments?"
                : "Permanently remove all chats and their attachments from this browser?"
              : "Replace this answer and discard later messages?"}
          </p>
          <div className="flex justify-end gap-2">
            <button className="pill" onClick={close}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                if (deleting) r.remove(id);
                else {
                  close();
                  r.send(Number(id));
                }
              }}
            >
              {deleting ? "Delete" : "Regenerate"}
            </button>
          </div>
        </div>
      )}
      {name === "Report" && (
        <div className="stack">
          <p>Save a report locally with your exported data.</p>
          <textarea
            aria-label="Report details"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button
            className="primary"
            disabled={!value.trim()}
            onClick={() => {
              r.patch({
                reports: [
                  ...r.data.reports,
                  (id || "Workspace") + " — " + value,
                ],
              });
              close();
              r.toast("Report saved locally");
            }}
          >
            Save report
          </button>
        </div>
      )}
      {(name === "Share" || name === "Copy text") && (
        <div className="stack">
          <textarea readOnly value={text} onFocus={(e) => e.target.select()} />
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text!);
                setCopied(true);
              } catch {
                document
                  .querySelector("dialog textarea")
                  ?.dispatchEvent(new Event("focus"));
                (
                  document.querySelector(
                    "dialog textarea",
                  ) as HTMLTextAreaElement
                )?.select();
              }
            }}
          >
            <Copy />
            {copied ? "Copied" : "Copy text"}
          </button>
          {typeof navigator.share === "function" && (
            <button
              className="pill"
              onClick={() =>
                navigator
                  .share({ title: c?.title || "Raina", text })
                  .catch(() => {})
              }
            >
              <Share />
              Share via device
            </button>
          )}
        </div>
      )}
      {name === "Chat details" && c && (
        <div className="stack">
          <h2>{c.title}</h2>
          <small>
            {date(c.updated)} · {c.messages.length} messages
          </small>
          <p className="whitespace-pre-wrap">
            {c.messages.at(-1)?.text.slice(0, 360)}
          </p>
          <button className="primary" onClick={() => r.openChat(c)}>
            Open chat
          </button>
        </div>
      )}
      {file && (
        <div className="stack">
          <b>{file.name}</b>
          <small>
            {date(file.date)} · {Math.ceil(file.size / 1024)} KB{" "}
            {file.source && " · " + file.source}
          </small>
          {file.mime.startsWith("image/") ? (
            <div
              className="detailImg"
              style={{ filter: name === "Edit image" ? filter : "" }}
            >
              <Thumb file={file} />
            </div>
          ) : (
            <pre className="overflow-auto max-h-52">{value}</pre>
          )}
          {name === "Edit image" ? (
            <>
              <select
                aria-label="Filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="contrast(1.25)">Contrast</option>
                <option value="brightness(1.2)">Brighten</option>
                <option value="grayscale(1)">Grayscale</option>
                <option value="saturate(1.6)">Vivid</option>
              </select>
              <button
                className="primary"
                onClick={async () => {
                  try {
                    const blob = await getFile(file.id);
                    if (!blob) return;
                    const a = await saveFile(
                      await artwork("", blob, filter),
                      !!r.temp,
                    );
                    r.setUploads([...r.uploads, a]);
                    close();
                  } catch {
                    close();
                    r.toast("Cannot edit this image format.");
                  }
                }}
              >
                Attach edited copy
              </button>
            </>
          ) : (
            <button
              className="primary"
              onClick={async () => {
                const b = await getFile(file.id);
                if (b) download(b, file.name);
              }}
            >
              <Download />
              Download
            </button>
          )}
        </div>
      )}
      {name === "Help & FAQ" && (
        <div className="stack">
          <h2>Where are my chats?</h2>
          <p>
            History and files stay in this browser. Temporary chats disappear
            when you leave them. Use Settings → Data Controls to export history.
          </p>
          <h2>How do replies work?</h2>
          <p>
            Local mode streams prepared answers, searches text files, creates
            wave graphics and looks up Wikipedia sources. For open-ended
            replies, enter your own trusted assistant service in General.
          </p>
          <h2>How do I use OPK?</h2>
          <p>
            Select OPK Developer from the model picker. You can ask coding
            questions and copy code directly from the conversation.
          </p>
        </div>
      )}
      {name === "Raina Pro" && (
        <div className="stack">
          <p>
            Paid upgrades are unavailable in this local workspace. All local
            tools are already enabled for Plus.
          </p>
          <button className="primary" onClick={close}>
            Done
          </button>
        </div>
      )}
    </Dialog>
  );
}
function Usage() {
  const r = useRaina();
  function meter(label: string, hours: number, limit: number) {
    const usage = r.data.usage.filter((t) => t > Date.now() - hours * 3600000);
    const remaining = Math.max(
      0,
      Math.round(100 - (usage.length / limit) * 100),
    );
    const ms = (usage[0] || Date.now()) + hours * 3600000 - Date.now();
    return (
      <div className="p-4">
        <div className="flex justify-between gap-2">
          <span>{label}</span>
          <span className="text-[var(--sub)]">{remaining}% remaining</span>
        </div>
        <div className="my-3 h-1 bg-[var(--border)] rounded-full">
          <motion.div
            className="rounded-full bg-[#0466C8] h-full"
            initial={{ width: 0 }}
            animate={{ width: remaining + "%" }}
            transition={{ duration: 0.55 }}
          />
        </div>
        <small className="text-[13px]">
          Resets in{" "}
          {hours === 5
            ? Math.ceil(ms / 3600000) + " hr"
            : Math.ceil(ms / 86400000) + " days"}
        </small>
      </div>
    );
  }
  return (
    <motion.div
      role="dialog"
      aria-label="Usage and limits"
      onKeyDown={(e) => {
        if (e.key === "Escape") r.setModal(null);
      }}
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: "spring", damping: 36, stiffness: 385 }}
      drag="x"
      dragConstraints={{ left: 0 }}
      dragSnapToOrigin
      dragElastic={0.05}
      onDragEnd={(_, info) => {
        if (info.offset.x > 70) r.setModal(null);
      }}
      className="fixed z-50 inset-0 overflow-auto touch-pan-y bg-[var(--paper)] p-5 text-[16px]"
    >
      <div className="max-w-xl mx-auto">
        <header className="relative flex items-center justify-center h-14 mb-5">
          <button
            autoFocus
            className="absolute left-0 flex items-center justify-center rounded-full border border-[var(--border)] size-12 shadow-sm"
            aria-label="Back"
            onClick={() => r.setModal(null)}
          >
            <ArrowLeft size={24} />
          </button>
          <b>Usage and limits</b>
        </header>
        <p className="mb-2 ml-4 text-[var(--sub)]">Plan limits</p>
        <div className="divide-y divide-[var(--border)] rounded-[27px] border border-[var(--border)]">
          {meter("5 hour usage limit", 5, 100)}
          {meter("Weekly usage limit", 168, 500)}
        </div>
        <p className="text-[var(--sub)] text-sm mt-3 mx-4">
          Shared across Raina and OPK. Based on activity in this browser.
        </p>
        <p className="mt-9 mb-2 ml-4 text-[var(--sub)] flex items-center gap-2">
          Usage limit resets <Info size={19} />
        </p>
        <p className="rounded-[27px] border border-[var(--border)] px-5 py-4">
          No usage limit resets available at this time.
        </p>
        <p className="mt-9 mb-2 ml-4 text-[var(--sub)]">Credits</p>
        <div className="divide-y divide-[var(--border)] rounded-[27px] border border-[var(--border)]">
          <div className="flex justify-between px-5 py-4">
            Credits remaining{" "}
            <span className="text-[var(--sub)]">0 Credits</span>
          </div>
          <button
            className="w-full px-5 py-4 text-left"
            onClick={() => r.show("Raina Pro")}
          >
            Add credits <span className="float-right">›</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
