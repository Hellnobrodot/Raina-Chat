import { useEffect, useState } from "react";
import { getFile } from "@/lib/files";
import { download, type Attachment, type Message } from "@/lib/data";
import { useRaina } from "@/lib/store";
import { ticker, quote, describe, notifyFor, reminder } from "@/lib/rainaTools";
export function Artifact({
  file,
  siblings,
}: {
  file: Attachment;
  siblings: Attachment[];
}) {
  const [open, set] = useState(false),
    [src, show] = useState("");
  const video = file.mime.startsWith("video/"),
    html = file.mime === "text/html",
    readable =
      file.mime.startsWith("text/") ||
      /\.(json|md|py|kt|js|jsx|tsx?|css|sql|java|cpp|dart|rs|go|swift|xml|yaml|obj|cube)$/i.test(
        file.name,
      );
  useEffect(() => {
    if (!open) return;
    let dead = false,
      url = "";
    async function load() {
      const blob = await getFile(file.id);
      if (!blob || dead) return;
      if (video) {
        url = URL.createObjectURL(blob);
        show(url);
        return;
      }
      if (!html) {
        const text = await blob.slice(0, 200000).text();
        if (!dead)
          show(text + (blob.size > 200000 ? "\nPreview truncated" : ""));
        return;
      }
      const doc = await blob.text();
      let head = "",
        foot = "";
      for (const f of siblings) {
        if (!["text/css", "text/javascript"].includes(f.mime)) continue;
        const b = await getFile(f.id);
        if (!b) continue;
        const data =
          "data:" +
          f.mime +
          ";base64," +
          (await new Promise<string>((ok, fail) => {
            const reader = new FileReader();
            reader.onload = () => ok(String(reader.result).split(",")[1]);
            reader.onerror = fail;
            reader.readAsDataURL(b);
          }));
        if (f.mime === "text/css")
          head += '<link rel="stylesheet" href="' + data + '">';
        else foot += '<script src="' + data + '"></script>';
      }
      if (!dead)
        show(
          "<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data: blob:; media-src data: blob:; form-action 'none'; base-uri 'none'\">" +
            head +
            doc +
            foot,
        );
    }
    load().catch(() => {
      if (!dead) show("Preview unavailable");
    });
    return () => {
      dead = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, file.id, siblings, video, html]);
  return (
    <section className="my-3 rounded-2xl border border-current/15 p-3">
      <div className="flex gap-3 flex-wrap items-center">
        <strong className="flex-1 break-all">{file.name}</strong>
        <button
          className="pill"
          onClick={async () => {
            const b = await getFile(file.id);
            if (b) download(b, file.name);
          }}
        >
          Download
        </button>
        {(html || video || readable) && (
          <button
            className="pill"
            onClick={() => {
              show("");
              set(!open);
            }}
          >
            {open ? "Close" : "Preview"}
          </button>
        )}
      </div>
      {open &&
        src &&
        (!video && !html ? (
          <pre className="max-h-96 overflow-auto text-xs whitespace-pre-wrap">
            {src}
          </pre>
        ) : video ? (
          <video controls src={src} className="max-h-96 w-full" />
        ) : (
          <iframe
            title={file.name}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            className="mt-3 w-full h-96 rounded-xl bg-white"
            srcDoc={src}
          />
        ))}
    </section>
  );
}
export function Desk({ messages }: { messages: Message[] }) {
  const r = useRaina(),
    pair = ticker(messages);
  const [watch, start] = useState(""),
    [status, set] = useState(""),
    [events, log] = useState<string[]>([]);
  const enabled = r.settings.network && r.settings.web;
  const last = messages.filter((m) => m.role === "user").at(-1)?.text || "";
  const mins = reminder(last);
  const [alarm, schedule] = useState<{ at: number; text: string } | null>(null);
  useEffect(() => {
    if (!alarm) return;
    const timer = window.setTimeout(
      () => {
        log((a) => ["Reminder · " + alarm.text, ...a].slice(0, 5));
        schedule(null);
        if (
          r.settings.alerts &&
          "Notification" in window &&
          Notification.permission === "granted"
        )
          try {
            new Notification("FXI reminder", { body: alarm.text });
          } catch {}
      },
      Math.max(0, alarm.at - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [alarm, r.settings.alerts]);
  const side =
    /\bbuy\b/i.test(last) && !/sell/i.test(last)
      ? "BUY"
      : /\bsell\b/i.test(last) && !/buy/i.test(last)
        ? "SELL"
        : "BOTH";
  useEffect(() => {
    if (!enabled || !watch) {
      start("");
      return;
    }
    const [symbol, filter] = watch.split(":");
    const controller = new AbortController();
    let seen = 0,
      timer = 0;
    async function check() {
      try {
        const q = await quote(symbol, controller.signal);
        if (controller.signal.aborted) return;
        set(describe(symbol, q).split("\n")[0]);
        if (notifyFor(q, seen, filter)) {
          const text = describe(symbol, q).split("\n")[0];
          log((a) => [text, ...a].slice(0, 5));
          if (
            r.settings.alerts &&
            "Notification" in window &&
            Notification.permission === "granted"
          )
            try {
              new Notification("FXI indicator", { body: text });
            } catch {}
        }
        seen = Math.max(seen, q.time);
      } catch {
        if (!controller.signal.aborted)
          set("Feed unavailable. Retrying in one minute.");
      }
      if (!controller.signal.aborted) timer = window.setTimeout(check, 60000);
    }
    check();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [watch, enabled, r.settings.alerts]);
  return (
    <aside
      className="mx-auto w-full max-w-[760px] px-4 py-2 text-sm max-h-[28vh] overflow-auto"
      aria-live="polite"
    >
      {alarm ? (
        <div>
          Reminder at {new Date(alarm.at).toLocaleTimeString()} while open{" "}
          <button className="pill" onClick={() => schedule(null)}>
            Cancel reminder
          </button>
        </div>
      ) : (
        mins > 0 && (
          <button
            className="pill"
            onClick={() =>
              schedule({ at: Date.now() + mins * 60000, text: last })
            }
          >
            Remind me in {mins} min · keep chat open
          </button>
        )
      )}
      {events.map((e, i) => (
        <p key={i} className="font-semibold">
          {e}
        </p>
      ))}
      {watch ? (
        <div>
          {status} · Watching {watch} while this chat stays open.{" "}
          <button
            className="pill"
            onClick={() => {
              start("");
              set("");
            }}
          >
            Stop watch
          </button>
        </div>
      ) : (
        pair && (
          <div>
            {enabled ? (
              <button
                className="pill"
                onClick={() => {
                  set("Checking candles…");
                  start(pair + ":" + side);
                  if (
                    r.settings.alerts &&
                    "Notification" in window &&
                    Notification.permission === "default"
                  )
                    void Notification.requestPermission().catch(() => {});
                }}
              >
                Alert me on {pair}/USD ·{" "}
                {side === "BOTH" ? "BUY or SELL" : side}
              </button>
            ) : (
              "Enable Network and Web for Coinbase alerts."
            )}
          </div>
        )
      )}
      {/scalp|auto.?trad|mt5|trade for me/i.test(last) &&
        !/(do not|don.t|stop|disable|no |never)/i.test(last) && (
          <div className="mt-2">
            Want me to help set up scalping? Orders require separate approval.{" "}
            <button
              className="pill"
              onClick={() => {
                r.openDot();
                r.setWorldIndex(0);
                r.setWorldPage("Trading mode");
              }}
            >
              Yes, review MT5 setup
            </button>
          </div>
        )}
    </aside>
  );
}
