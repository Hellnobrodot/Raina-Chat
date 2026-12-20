import { useState, useRef, useEffect, useLayoutEffect } from "react";
import {
  Plus,
  ArrowUp,
  AudioLines,
  Mic,
  SlidersHorizontal,
  Image as Picture,
  Paperclip,
  Camera,
  Cloud,
  FolderGit2,
  Link2,
  X,
  Square,
  Monitor,
  MicOff,
} from "lucide-react";
import { useRaina } from "@/lib/store";
import { Icon, Popup, Switch } from "./UI";
import { plugins } from "@/lib/data";
import { forget } from "@/lib/files";
type Recognition = {
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onend: () => void;
  onerror: () => void;
};
export default function Composer() {
  const r = useRaina(),
    { draft, data, uploads, input, pop, voice } = r;
  const file = useRef<HTMLInputElement>(null),
    photo = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null);
  const speech = useRef<Recognition | null>(null),
    [listening, setListening] = useState(false);
  useLayoutEffect(() => {
    const el = input.current;
    if (el) {
      el.style.height = "0px";
      el.style.height = Math.min(200, el.scrollHeight) + "px";
    }
  }, [draft, input, r.route]);
  useEffect(
    () => () => {
      speech.current?.stop();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  function listen(mode = false) {
    if (listening) {
      speech.current?.stop();
      return;
    }
    const browser = window as unknown as Record<string, new () => Recognition>;
    const API = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!API) {
      r.toast("Speech recognition is unavailable in this browser.");
      return;
    }
    const rec = new API();
    speech.current = rec;
    rec.lang = (
      { English: "en-GH", French: "fr-FR", Twi: "ak-GH" } as Record<
        string,
        string
      >
    )[r.settings.language];
    rec.onresult = (e) =>
      r.fill([draft, e.results[0][0].transcript].filter(Boolean).join(" "));
    rec.onerror = () => {
      r.toast("Microphone unavailable. Check browser permissions.");
      r.setVoice(false);
    };
    rec.onend = () => setListening(false);
    try {
      rec.start();
      setListening(true);
      if (mode) r.setVoice(true);
    } catch {
      r.toast("Unable to start dictation");
    }
  }
  const options = [
    {
      icon: Monitor,
      name: "Upload from Computer",
      desc: "Documents, images and code",
      ref: file,
    },
    {
      icon: Picture,
      name: "Upload Photo",
      desc: "Choose from your photos",
      ref: photo,
    },
    { icon: Camera, name: "Take Photo", desc: "Use your camera", ref: camera },
    { icon: Cloud, name: "Connect Google Drive", desc: "Import documents" },
    { icon: Cloud, name: "Connect OneDrive", desc: "Import files" },
    { icon: FolderGit2, name: "Connect GitHub", desc: "Import source code" },
  ];
  const placeholder = (
    {
      English: "Ask anything...",
      French: "Posez une question...",
      Twi: "Bisa biribiara...",
    } as Record<string, string>
  )[r.settings.language];
  return (
    <div className="w-full mx-auto max-w-[814px] shrink-0 px-5 md:px-6 pt-2 pb-1.5 md:pb-4">
      <div
        className="bg-[var(--paper)] rounded-[30px] border border-[var(--border)] px-1.5 py-1.5 md:p-3 shadow-[0_2px_14px_rgba(0,0,0,.055)] md:shadow-[0_4px_24px_rgba(0,0,0,.07)] focus-within:border-neutral-400"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          r.attach(e.dataTransfer.files);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) input.current?.focus();
        }}
      >
        {(uploads.length > 0 || data.tools.length > 0 || voice) && (
          <div className="chips">
            {uploads.map((f) => (
              <button
                key={f.id}
                title={"Remove " + f.name}
                onClick={() => {
                  r.setUploads((prev) => prev.filter((a) => a.id !== f.id));
                  forget(f.id);
                }}
              >
                <Paperclip />
                <span className="truncate">{f.name}</span>
                <X />
              </button>
            ))}
            {data.tools.map((name) => (
              <button key={name} onClick={() => r.tool(name)}>
                {name}
                <X />
              </button>
            ))}
            {voice && (
              <button
                onClick={() => {
                  r.setVoice(false);
                  speech.current?.stop();
                  window.speechSynthesis?.cancel();
                }}
              >
                Voice mode
                <X />
              </button>
            )}
          </div>
        )}
        {!r.settings.endpoint &&
          (r.model === 3 ||
            data.tools.some((t) =>
              ["Research", "Web", "Browser"].includes(t),
            )) && (
            <small className="px-2">
              Your search text will be sent to Wikipedia.
            </small>
          )}
        <div className="flex items-end gap-0.5 md:contents">
          <Icon
            icon={Plus}
            label="Attach"
            className="md:hidden!"
            data-pop
            onClick={(e) => r.toggle("attach", e)}
          />
          <textarea
            className="w-full min-w-0 block resize-none outline-none! text-[16px] leading-6 min-h-11 max-h-[min(200px,25dvh)] px-1 md:px-2 py-2.5 placeholder:text-center md:placeholder:text-left placeholder:text-[var(--dim)] md:mb-3"
            ref={input}
            rows={1}
            aria-label="Message"
            value={draft}
            placeholder={
              listening
                ? "Listening…"
                : r.dot
                  ? "Message Dot"
                  : r.current?.messages.length
                    ? "Follow up"
                    : r.model === 1
                      ? "Message OPK"
                      : placeholder.replace("...", "")
            }
            onChange={(e) => r.setDraft(e.target.value)}
            onPaste={(e) => {
              if (e.clipboardData.files.length) r.attach(e.clipboardData.files);
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                innerWidth >= 768
              ) {
                e.preventDefault();
                r.send();
              }
            }}
          />
          <div className="contents md:flex md:items-center md:gap-1.5">
            <Icon
              icon={Plus}
              label="Attach"
              className="hidden! md:flex! border border-[var(--border)]"
              data-pop
              onClick={(e) => r.toggle("attach", e)}
            />
            <button
              aria-label="Tools"
              className="hidden md:flex items-center gap-2 rounded-full px-3 h-9 hover:bg-[var(--soft)] text-sm font-medium"
              data-pop
              onClick={(e) => r.toggle("tools", e)}
            >
              <SlidersHorizontal size={17} />
              Tools
            </button>
            <div className="hidden md:block grow" />
            <Icon
              label={listening ? "Stop listening" : "Dictate"}
              aria-pressed={listening}
              icon={listening ? MicOff : Mic}
              onClick={() => listen()}
            />
            <button
              ref={r.voiceButton}
              type="button"
              aria-label="Voice mode"
              onClick={() => {
                if (voice) {
                  r.setVoice(false);
                  window.speechSynthesis?.cancel();
                  speech.current?.stop();
                } else listen(true);
              }}
              className={
                "hidden items-center justify-center size-10 rounded-full bg-[var(--ink)] text-[var(--paper)] hover:opacity-80 " +
                (!r.busy && !draft.trim() && !uploads.length ? "md:flex" : "")
              }
            >
              <AudioLines size={21} />
            </button>
            {r.busy || draft.trim() || !!uploads.length ? (
              <button
                type="button"
                aria-label={r.busy ? "Stop generating" : "Send message"}
                onClick={() => (r.busy ? r.stop() : r.send())}
                className="flex shrink-0 items-center justify-center size-11 rounded-full"
              >
                <span className="flex items-center justify-center rounded-full size-9 bg-[var(--ink)] text-[var(--paper)]">
                  {r.busy ? (
                    <Square size={14} fill="currentColor" />
                  ) : (
                    <ArrowUp size={21} />
                  )}
                </span>
              </button>
            ) : null}
          </div>
        </div>
        {[file, photo, camera].map((ref, i) => (
          <input
            hidden
            type="file"
            key={i}
            ref={ref}
            multiple={i !== 2}
            accept={i ? "image/*" : undefined}
            capture={i === 2 ? "environment" : undefined}
            onChange={(e) => {
              if (e.target.files) r.attach(e.target.files);
              e.target.value = "";
            }}
          />
        ))}
      </div>
      <div className="hidden md:block text-center mt-3 text-xs text-[var(--sub)]">
        {r.temp && <b>Temporary Chat · </b>}Raina can make mistakes. Check
        important info.
      </div>
      {pop?.name === "attach" && (
        <Popup width={280} up>
          <button
            className="md:hidden!"
            data-pop
            onClick={(e) => r.toggle("tools", e)}
          >
            <SlidersHorizontal />
            Tools
          </button>
          {options.map(({ name, desc, icon: I, ref }) => (
            <button
              key={name}
              className="row"
              onClick={() => {
                r.setPop(null);
                if (ref) ref.current?.click();
                else r.show("Import files", name.replace("Connect ", ""));
              }}
            >
              <I />
              <span>
                {name}
                <small>{desc}</small>
              </span>
            </button>
          ))}
          <hr />
          <button onClick={() => r.settingsOpen("Connectors")}>
            <Link2 />
            Connectors
          </button>
        </Popup>
      )}
      {pop?.name === "tools" && (
        <Popup width={280} up>
          {plugins.slice(0, 5).map(({ name, icon: I, chip }) => (
            <div key={name} className="toolrow">
              <button onClick={() => r.tool(chip)}>
                <I />
                {name}
              </button>
              <Switch
                label={name}
                on={data.tools.includes(chip)}
                click={() => r.tool(chip)}
              />
            </div>
          ))}
          <hr />
          <button onClick={() => r.settingsOpen("Plugins")}>
            <Plus />
            Manage plugins
          </button>
        </Popup>
      )}
    </div>
  );
}
