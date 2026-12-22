import { useEffect, useRef, useState } from "react";
import { useRaina } from "@/lib/store";
import { desktop } from "@/lib/desktop";
import { ticker } from "@/lib/rainaTools";
import { download } from "@/lib/data";
import {
  SlidersHorizontal,
  X,
  Camera,
  ArrowUpRight,
  Film,
  Layers,
  Box,
  ScanEye,
  CodeXml,
} from "lucide-react";
type State = {
  watches: Record<string, { status: string; side: string }>;
  events: { time: number; text: string }[];
};
const actions = [
  [
    "Poster",
    "Layered PSD + live type",
    '/poster "Beyond borders" #C5F578',
    Layers,
  ],
  ["Motion", "Logo, sound & title", '/motion "Raina" #071B4D /sfx 4', Film],
  ["After Effects", "Editable composition", '/ae "Beyond borders"', Film],
  ["3D model", "Wave ring · OBJ", "/obj wave", Box],
  [
    "Vision",
    "Attach an image first",
    "/vision Review the layout, contrast, type hierarchy and spacing. Suggest precise changes.",
    ScanEye,
  ],
  [
    "Color grade",
    "Premiere / Resolve LUT",
    "/lut cinematic",
    SlidersHorizontal,
  ],
  [
    "Web app",
    "Responsive interface",
    "Build a self-contained HTML prototype with mobile and desktop layouts, accessible controls, realistic sample data and functional interactions for ",
    CodeXml,
  ],
  [
    "Android",
    "React Native · TypeScript",
    "Build an Expo React Native app. Return complete fenced tsx App.tsx, json package.json and typescript supporting files, with accessible native controls and setup notes for ",
    CodeXml,
  ],
] as const;
function Grade() {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, set] = useState(""),
    [contrast, C] = useState(106),
    [sat, S] = useState(96),
    [light, L] = useState(100),
    [start, A] = useState(0),
    [end, B] = useState(0),
    [msg, say] = useState("");
  const [busy, run] = useState(false);
  useEffect(() => () => URL.revokeObjectURL(src), [src]);
  const filter =
    "contrast(" +
    contrast +
    "%) saturate(" +
    sat +
    "%) brightness(" +
    light +
    "%)";
  async function encode() {
    const v = ref.current!;
    run(true);
    say("Keep this panel open during export.");
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d")!;
    let stream: MediaStream | undefined,
      sound: MediaStream | undefined,
      frame = 0;
    try {
      if (
        !Number.isFinite(end) ||
        end <= start ||
        end - start > 60 ||
        start < 0 ||
        end > v.duration + 0.01
      )
        throw Error();
      const ratio = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
      canvas.width = Math.round((v.videoWidth * ratio) / 2) * 2;
      canvas.height = Math.round((v.videoHeight * ratio) / 2) * 2;
      v.pause();
      v.currentTime = start;
      if (v.seeking) await new Promise<void>((ok) => (v.onseeked = () => ok()));
      stream = canvas.captureStream(30);
      const source = v as HTMLVideoElement & {
        captureStream: () => MediaStream;
      };
      sound = source.captureStream();
      sound.getAudioTracks().forEach((t) => stream!.addTrack(t));
      const rec = new MediaRecorder(stream, {
          mimeType: "video/webm",
          videoBitsPerSecond: 3000000,
        }),
        chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      const done = new Promise<void>((ok, fail) => {
        rec.onstop = () => ok();
        rec.onerror = fail;
      });
      function draw() {
        ctx.filter = filter;
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        if (v.currentTime >= end || v.ended || !v.isConnected || v.paused) {
          if (rec.state !== "inactive") rec.stop();
        } else frame = requestAnimationFrame(draw);
      }
      await v.play();
      rec.start();
      draw();
      await done;
      if (!v.isConnected || v.currentTime < end - 0.15 || !chunks.length)
        throw Error();
      download(new Blob(chunks, { type: "video/webm" }), "Raina-cut.webm");
      say("Exported WebM.");
    } catch {
      say("Use Chrome with a valid clip of up to 60 seconds.");
    } finally {
      v.pause();
      cancelAnimationFrame(frame);
      [stream, sound].forEach((s) => s?.getTracks().forEach((t) => t.stop()));
      run(false);
    }
  }
  return (
    <div className="grid gap-3">
      <input
        type="file"
        accept="video/*"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            set(URL.createObjectURL(f));
            A(0);
            B(0);
            say("");
          }
        }}
      />
      {src && (
        <>
          <video
            ref={ref}
            className="w-full max-h-64 bg-black rounded-xl"
            controls={!busy}
            src={src}
            style={{ filter }}
            onLoadedMetadata={(e) => B(Math.min(60, e.currentTarget.duration))}
          />
          <fieldset disabled={busy} className="grid gap-2">
            {(
              [
                ["Contrast", contrast, C],
                ["Saturation", sat, S],
                ["Exposure", light, L],
              ] as const
            ).map(([k, value, fn]) => (
              <label key={k} className="flex gap-3">
                {k}{" "}
                <input
                  className="flex-1"
                  type="range"
                  min={0}
                  max={200}
                  value={value}
                  onChange={(e) => fn(+e.target.value)}
                />
                {value}%
              </label>
            ))}
            <div className="flex gap-3 flex-wrap">
              {(
                [
                  ["In", start, A],
                  ["Out", end, B],
                ] as const
              ).map(([k, v, fn]) => (
                <label key={k}>
                  {k} (s){" "}
                  <input
                    type="number"
                    className="w-20 rounded border px-1"
                    step=".1"
                    min={0}
                    value={v}
                    onChange={(e) => fn(+e.target.value)}
                  />
                </label>
              ))}
              <button onClick={encode} className="pill">
                Export cut
              </button>
            </div>
          </fieldset>
          {msg}
        </>
      )}
    </div>
  );
}
export default function StudioPanel() {
  const r = useRaina(),
    dialog = useRef<HTMLDialogElement>(null);
  const [tab, T] = useState("Create"),
    [status, set] = useState(""),
    [data, D] = useState<State>(),
    [open, O] = useState(false);
  const pair = ticker(r.current?.messages || []);
  const [pick, P] = useState("BTC"),
    [side, F] = useState("BOTH");
  useEffect(() => {
    if (pair) P(pair);
  }, [pair]);
  useEffect(() => {
    if (!open || tab !== "Desktop") return;
    let dead = false;
    const refresh = () =>
      desktop<State>("status")
        .then((a) => {
          if (!dead) D(a);
        })
        .catch(() => {
          if (!dead) D(undefined);
        });
    refresh();
    const id = setInterval(refresh, 15000);
    return () => {
      dead = true;
      clearInterval(id);
    };
  }, [tab, open]);
  async function screen() {
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const v = document.createElement("video");
      v.srcObject = stream;
      v.muted = true;
      await v.play();
      await new Promise((ok) => v.requestVideoFrameCallback(ok));
      const c = document.createElement("canvas");
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      c.getContext("2d")!.drawImage(v, 0, 0);
      const blob = await new Promise<Blob>((ok, fail) =>
        c.toBlob((b) => (b ? ok(b) : fail())),
      );
      await r.attach([new File([blob], "Screen.png", { type: "image/png" })]);
      r.setDraft(
        "/vision Review this screen and explain what needs attention.",
      );
      dialog.current?.close();
    } catch {
      set("No screen was attached.");
    } finally {
      stream?.getTracks().forEach((t) => t.stop());
    }
  }
  async function watch(pair: string, side: string) {
    if (
      side !== "STOP" &&
      !window.confirm(
        "Monitor " +
          pair +
          "/USD on this PC after chat closes? This sends the symbol to Coinbase and saves indicator alerts on this device until stopped. No trades.",
      )
    )
      return;
    try {
      D(await desktop<State>("watch", { pair, side }));
      set(side === "STOP" ? "Stopped." : "Watch saved on desktop.");
    } catch {
      set("Desktop helper offline.");
    }
  }
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-wrap items-center gap-3 px-4 text-sm">
      <button className="rounded-full bg-[var(--soft)] px-3 py-1.5" onClick={() => r.setDraft(r.draft.startsWith("Build a website in one") ? r.draft : "Build a website in one complete HTML code block with inline CSS and JavaScript for " + r.draft)}>HTML preview</button>
      <button className="rounded-full bg-[var(--soft)] px-3 py-1.5" onClick={() => r.setDraft(r.draft.startsWith("/poster") ? r.draft : "/poster " + r.draft)}>Design poster</button>
      <button
        className="flex items-center gap-2 py-1.5"
        onClick={() => {
          O(true);
          dialog.current?.showModal();
        }}
      >
        <SlidersHorizontal size={15} /> Studio
      </button>
      <dialog
        ref={dialog}
        onClose={() => O(false)}
        aria-label="Raina Studio" className="m-auto w-[94vw] max-w-[660px] max-h-[82dvh] overflow-auto rounded-3xl p-5 backdrop:bg-black/55"
        style={{ background: "var(--paper,#f7f8fa)", color: "var(--ink,#152233)" }}
      >
        <header className="flex justify-between items-center mb-4">
          <strong className="text-xl">Raina Studio</strong>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </header>
        <div className="flex gap-2 mb-4">
          {["Create", "Video", "Desktop"].map((a) => (
            <button
              key={a}
              className="px-3 py-2 rounded-full"
              style={
                a === tab
                  ? { background: "#192c42", color: "white" }
                  : { background: "var(--soft)" }
              }
              onClick={() => {
                T(a);
                set("");
              }}
            >
              {a}
            </button>
          ))}
        </div>
        {open && tab === "Create" && (
          <div className="grid grid-cols-2 gap-2">
            {actions.map(([title, desc, text, Icon]) => (
              <button
                key={title}
                className="text-left rounded-2xl p-4 grid gap-1"
                style={{ background: "var(--soft)" }}
                onClick={() => {
                  r.setDraft(text);
                  dialog.current?.close();
                }}
              >
                <span className="flex justify-between mb-3">
                  <Icon size={20} />
                  <ArrowUpRight size={15} />
                </span>
                <strong>{title}</strong>
                <small>{desc}</small>
              </button>
            ))}
          </div>
        )}
        {open && tab === "Video" && <Grade />}
        {open && tab === "Desktop" && (
          <div className="grid gap-4">
            <button className="pill" onClick={screen}>
              <Camera size={16} /> Attach one screen capture
            </button>
            <small>
              Choose a window or screen. Review the image before sending it to
              local vision.
            </small>
            <button
              className="pill"
              onClick={async () => {
                try {
                  const a =
                    await desktop<Record<string, string | boolean>>("health");
                  set(
                    Object.entries(a)
                      .map(
                        ([k, v]) =>
                          k +
                          " · " +
                          (v === true ? "installed" : v || "unavailable"),
                      )
                      .join("  /  "),
                  );
                } catch {
                  set(
                    "Start the helper with node scripts/desktop.mjs on your PC.",
                  );
                }
              }}
            >
              Test local models and Adobe apps
            </button>
            <strong>Desktop FXI</strong>
            {!data ? (
              <p>
                Offline. Run node scripts/desktop.mjs on your PC and open local
                Raina.
              </p>
            ) : (
              <>
                <p>
                  Shared on this PC. Watches require the helper, internet and an
                  awake computer. No orders are placed.
                </p>
                <div className="flex flex-wrap gap-3">
                  <select
                    aria-label="Market"
                    value={pick}
                    onChange={(e) => P(e.target.value)}
                  >
                    {["BTC", "ETH", "SOL", "ADA", "XRP", "DOGE"].map((x) => (
                      <option key={x} value={x}>
                        {x}/USD
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Signal"
                    value={side}
                    onChange={(e) => F(e.target.value)}
                  >
                    {["BUY", "SELL", "BOTH"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <button
                    className="pill"
                    disabled={
                      !r.settings.web || !r.settings.network || !!r.temp
                    }
                    onClick={() => watch(pick, side)}
                  >
                    Watch after closing chat
                  </button>
                </div>
                {Object.entries(data.watches).map(([k, v]) => (
                  <div key={k}>
                    {k} · {v.side} · {v.status}{" "}
                    <button className="pill" onClick={() => watch(k, "STOP")}>
                      Stop
                    </button>
                  </div>
                ))}
                {data.events.map((e, i) => (
                  <p key={i}>{e.text}</p>
                ))}
              </>
            )}
          </div>
        )}
        {status && (
          <p role="status" className="mt-3">
            {status}
          </p>
        )}
      </dialog>
    </div>
  );
}

