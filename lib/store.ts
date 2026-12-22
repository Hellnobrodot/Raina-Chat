"use client";
import { bundle } from "./webFiles";
import { afterEffects, poster, mesh, lut } from "./creative";
import { vision } from "./desktop";
import { sources } from "./rainaTools";
import { generate, motion } from "./production";
import {
  useState,
  useLayoutEffect,
  useEffect,
  useRef,
  useContext,
  createContext,
  useCallback,
} from "react";
import {
  Data,
  Chat,
  Message,
  Settings,
  Attachment,
  initial,
  uid,
  download,
  models,
  assistants,
} from "./data";
import { forget, purgeTemp, saveFile, getFile } from "./files";
import { reply } from "./reply";
import { artwork } from "./studio";
export type Pop = { name: string; rect: DOMRect; id?: string };
type Modal = {
  anchor?: number;
  sentAt?: number;
  name: string;
  id?: string;
  text?: string;
  file?: Attachment;
};
const key = "raina.workspace.v1";
export function useWorkspace() {
  const [data, setData] = useState<Data>(initial),
    [ready, setReady] = useState(false);
  const [route, setRoute] = useState("new"),
    [model, setModel] = useState(0),
    [temp, setTemp] = useState<Chat | null>(null);
  const [collapsed, setCollapsed] = useState(false),
    [drawer, setDrawer] = useState(false),
    [query, setQuery] = useState("");
  const [pop, setPop] = useState<Pop | null>(null),
    [modal, changeModal] = useState<Modal | null>(null),
    [tab, setTab] = useState("General");
  const settingsParent = useRef(false);
  const [settingsPath, setSettingsPath] = useState<string[]>([]);
  const [watchPlan, setWatchPlan] = useState({
    pair: "EURUSD",
    duration: "15 min",
  });
  const [worldIndex, changeWorld] = useState(-1);
  const [worldPath, setWorldPath] = useState<string[]>([]);
  const worldPage = worldPath.at(-1) || "";
  function setWorldPage(page: string) {
    setWorldPath((path) => (page ? [...path, page] : []));
  }
  function setWorldIndex(index: number) {
    setWorldPage("");
    changeWorld(index);
  }
  const [tempSheet, setTempSheet] = useState(false);
  const [, recheckLayers] = useState(0);
  const [modelSheet, setModelSheet] = useState(false);
  function setModal(next: Modal | null) {
    if (!next && settingsParent.current) {
      settingsParent.current = false;
      changeModal({ name: "Settings" });
      return;
    }
    settingsParent.current =
      modal?.name === "Settings" && !!next && next.name !== "Settings";
    changeModal(next);
  }
  const [draft, setDraft] = useState(""),
    [uploads, setUploads] = useState<Attachment[]>([]),
    [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(""),
    [busy, setBusy] = useState(""),
    [partial, setPartial] = useState("");
  const [voice, setVoice] = useState(false),
    [canvas, setCanvas] = useState(false),
    [canvasText, setCanvasText] = useState("");
  const [hub, setHub] = useState(false);
  const [pinTool, setPinTool] = useState("");
  const voiceButton = useRef<HTMLButtonElement>(null);
  const timer = useRef<number>(0),
    controller = useRef<AbortController | null>(null),
    search = useRef<HTMLInputElement>(null),
    input = useRef<HTMLTextAreaElement>(null);
  const [page, id, mode] = route.split("/"),
    settings =
      data.settings.language === "System default"
        ? {
            ...data.settings,
            language:
              typeof navigator !== "undefined" &&
              navigator.language.startsWith("fr")
                ? "French"
                : typeof navigator !== "undefined" &&
                    navigator.language.startsWith("tw")
                  ? "Twi"
                  : "English",
          }
        : data.settings;
  const current =
    temp || data.chats.find((c) => page === "chat" && c.id === id);
  const assistant =
    current?.assistant ||
    (page === "assistant" ? decodeURIComponent(id) : undefined);
  const project = data.projects.find(
    (p) => p.id === (page === "project" ? id : current?.project),
  );
  const isHome =
    ["new", "chat", "assistant", "temp"].includes(page) ||
    (page === "project" && mode === "new");
  const [personal, setPersonal] = useState(true);
  const privateChat = !!temp && !personal;
  const [dot, setWorld] = useState(false);
  function openDot() {
    setDrawer(false);
    setHub(false);
    setWorld(true);
  }
  function returnHome(choice?: number) {
    setWorld(false);
    if (choice !== undefined) selectModel(choice);
  }
  function pinShortcut(name: string) {
    const next = pinTool === name ? "" : name;
    setPinTool(next);
    localStorage.setItem("raina.shortcut", next);
    toast(next ? name + " pinned" : "Shortcut unpinned");
  }

  function toast(text: string) {
    setNotice(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 3300);
  }
  function patch(d: Partial<Data>) {
    setData((prev) => ({ ...prev, ...d }));
  }
  function prefs(s: Partial<Settings>) {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...s } }));
  }
  function changeChat(cid: string, update: Partial<Chat>) {
    if (temp?.id === cid) {
      setTemp((t) => (t ? { ...t, ...update } : null));
      return;
    }
    setData((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === cid ? { ...c, ...update } : c)),
    }));
  }
  function stop() {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    controller.current?.abort();
    controller.current = null;
    setBusy("");
    setPartial("");
  }
  const resetNav = useCallback((preserve = false) => {
    stop();
    setWorld(false);
    setHub(false);
    setPop(null);
    settingsParent.current = false;
    changeModal(null);
    setWorldIndex(-1);
    setModelSheet(false);
    setTempSheet(false);
    setDrawer(false);
    setEditing("");
    setQuery("");
    setDraft("");
    setVoice(false);
    setCanvas(false);
    setCanvasText("");
    setTemp(null);
    setPersonal(true);
    purgeTemp();
    setUploads((prev) => {
      if (!preserve) prev.forEach((f) => forget(f.id));
      return [];
    });
  }, []);
  const restoreRoute = useRef<() => void>(() => {});
  const dismissing = useRef(false);
  const overlay = !!(
    modal ||
    drawer ||
    pop ||
    tempSheet ||
    modelSheet ||
    canvas ||
    (!hub && dot && worldIndex >= 0)
  );
  const view = hub ? "more" : dot ? "aether" : "chat";
  function commitRoute(path: string) {
    const state = { rainaView: "chat", rainaRoute: path };
    if (history.state?.rainaOverlay)
      history.replaceState(state, "", "#" + path);
    else history.pushState(state, "", "#" + path);
  }
  // One browser entry shields the current route while transient screens are stacked.
  function closeLayer() {
    const caution = document.querySelector("dialog.caution[open]");
    if (caution) {
      caution.dispatchEvent(new Event("cancel"));
      return;
    }
    const dialog = document.querySelector<HTMLDialogElement>(
      "dialog.photo-dialog[open],dialog.temp-sheet[open]",
    );
    if (dialog) {
      dialog.close();
      setTempSheet(false);
      return;
    }
    if (modal?.name === "Settings") {
      window.dispatchEvent(new Event("raina-back"));
      return;
    }
    if (modal) {
      setModal(null);
      return;
    }
    if (pop) {
      setPop(null);
      return;
    }
    if (modelSheet) {
      setModelSheet(false);
      return;
    }
    if (drawer) {
      setDrawer(false);
      return;
    }
    if (canvas) {
      setCanvas(false);
      return;
    }
    if (dot && !hub && worldIndex >= 0)
      worldPage ? setWorldPath((path) => path.slice(0, -1)) : setWorldIndex(-1);
  }
  useLayoutEffect(() => {
    if (!ready) return;
    const current = history.state;
    const base = { rainaView: view, rainaRoute: route };
    if (!current?.rainaView || current.rainaRoute !== route)
      history.replaceState(base, "");
    else if (current.rainaView !== view) {
      if (current.rainaOverlay) history.replaceState(base, "");
      else history.pushState(base, "");
    }
    if (overlay && !history.state?.rainaOverlay)
      history.pushState({ ...base, rainaOverlay: true }, "");
    if (!overlay && history.state?.rainaOverlay && !dismissing.current) {
      dismissing.current = true;
      history.back();
    }
    function popBack(e: PopStateEvent) {
      if (dismissing.current) {
        dismissing.current = false;
        return;
      }
      if (overlay && !e.state?.rainaOverlay) {
        closeLayer();
        // A nested settings page can close without changing the outer modal.
        recheckLayers((n) => n + 1);
        return;
      }
      if (e.state?.rainaRoute !== route) restoreRoute.current();
      setWorld(e.state?.rainaView === "aether");
      setHub(e.state?.rainaView === "more");
    }
    window.addEventListener("popstate", popBack);
    return () => window.removeEventListener("popstate", popBack);
  });
  function backScreen() {
    if (overlay) closeLayer();
    else if (history.state?.rainaView && history.length > 1) history.back();
    else go();
  }
  function go(path = "new", selected = 0, preserve = false) {
    resetNav(preserve);
    setModel(selected);
    setRoute(path);
    if (path === "temp")
      setTemp({
        id: uid(),
        title: "Temporary chat",
        updated: Date.now(),
        messages: [],
        model: selected,
      });
    if (location.hash !== "#" + path) commitRoute(path);
  }
  function openChat(c: Chat) {
    go("chat/" + c.id, c.model);
  }
  function selectModel(index: number) {
    setModelSheet(false);
    setHub(false);
    setPop(null);
    setModal(null);
    setDrawer(false);
    if (!isHome) {
      go("new", index);
      return;
    }
    if (
      index === 1 &&
      data.tools.some((t) =>
        ["Image", "Illustrate", "Research", "Web", "Browser"].includes(t),
      )
    ) {
      patch({
        tools: data.tools.filter(
          (t) =>
            !["Image", "Illustrate", "Research", "Web", "Browser"].includes(t),
        ),
      });
    }
    setModel(index);
    if (current) changeChat(current.id, { model: index });
  }
  function show(name: string, id?: string, text?: string) {
    setPop(null);
    setModal({ name, id, text });
  }
  function settingsOpen(section = "Settings") {
    setSettingsPath([]);
    setTab(section);
    show("Settings");
    setDrawer(false);
  }
  function toggle(name: string, e: React.MouseEvent, id?: string) {
    const rect = e.currentTarget.getBoundingClientRect();
    setPop((prev) =>
      prev?.name === name && prev.id === id ? null : { name, rect, id },
    );
  }
  function tool(name: string) {
    if (privateChat) return toast("Plugins are off in unpersonalized chat.");
    setData((prev) => ({
      ...prev,
      tools: prev.tools.includes(name)
        ? prev.tools.filter((t) => t !== name)
        : [...prev.tools, name],
    }));
  }
  function focusSearch() {
    setHub(false);
    setDrawer(innerWidth < 1024);
    setCollapsed(false);
    window.setTimeout(() => search.current?.focus(), 100);
  }
  function fill(text: string) {
    setDraft(text);
    requestAnimationFrame(() => input.current?.focus());
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied to clipboard");
    } catch {
      show("Copy text", undefined, text);
    }
  }
  function archive(c: Chat) {
    changeChat(c.id, { archived: !c.archived });
    setPop(null);
    if (c.id === current?.id) go();
    toast(c.archived ? "Chat restored" : "Archived · Restore in Data Controls");
  }
  function remove(cid?: string) {
    const removeAll = !cid;
    data.chats
      .filter((c) => removeAll || c.id === cid)
      .forEach((c) =>
        c.messages.forEach((m) => m.files?.forEach((f) => forget(f.id))),
      );
    patch({ chats: data.chats.filter((c) => !removeAll && c.id !== cid) });
    setModal(null);
    if (removeAll || cid === current?.id) go();
    toast(removeAll ? "All chats deleted" : "Chat deleted");
  }
  useEffect(() => {
    let db = initial;
    try {
      const raw = localStorage.getItem(key);
      if (raw) db = JSON.parse(raw);
      if (!db.settings.compactReplies) {
        if (db.settings.font === 15) db.settings.font = 14;
        db.settings.compactReplies = true;
      }
      if (db.settings.theme === "Light Blue") {
        db.settings.theme = "White";
        db.settings.accent = "#0466C8";
      }
      setPinTool(localStorage.getItem("raina.shortcut") || "");
      setCollapsed(localStorage.getItem("raina.collapsed") === "true");
    } catch {
      toast("Could not load local storage");
    }
    if (!db.settings.homeLaunch) {
      if (db.settings.start !== "OPK" && db.settings.start !== "Chat")
        db.settings.start = "Home";
      db.settings.homeLaunch = true;
    }
    db.settings.accent = "#0466C8";
    setData({ ...db, settings: { ...initial.settings, ...db.settings } });
    function sync() {
      resetNav();
      const path = location.hash.slice(1),
        [kind, ref] = path.split("/");
      let saved = db;
      try {
        saved = JSON.parse(localStorage.getItem(key) || "null") || db;
      } catch {}
      const chat = saved.chats.find((c) => c.id === ref);
      const valid =
        kind === "chat"
          ? !!chat
          : kind === "project"
            ? saved.projects.some((p) => p.id === ref)
            : [
                "library",
                "images",
                "explore",
                "raina-motion",
                "projects",
                "new",
              ].includes(kind) ||
              (kind === "assistant" &&
                assistants.some((a) => encodeURIComponent(a.name) === ref));
      setRoute(valid ? path : "new");
      setModel(
        chat?.model ??
          (kind === "new" || !kind
            ? localStorage.getItem("raina.model") === "5"
              ? 0
              : Number(localStorage.getItem("raina.model")) || 0
            : 0),
      );
    }
    sync();
    if (!location.hash) {
      const start = db.settings.start || "Home";
      if (
        start === "AETHER" ||
        (start === "Last used" &&
          localStorage.getItem("raina.world") === "AETHER")
      )
        setWorld(true);
      if (start === "OPK" || start === "Chat")
        setModel(start === "OPK" ? 1 : 0);
    }
    setReady(true);
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        focusSearch();
      }
      if (e.key === "Escape") {
        setPop(null);
        setDrawer(false);
        setHub(false);
      }
    }
    addEventListener("keydown", keys);
    restoreRoute.current = sync;
    return () => {
      removeEventListener("keydown", keys);

      controller.current?.abort();
    };
  }, [resetNav]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
      localStorage.setItem("raina.collapsed", String(collapsed));
      localStorage.setItem("raina.world", dot ? "AETHER" : "Chat");
      localStorage.setItem("raina.model", String(model));
    } catch {
      toast("Storage full or unavailable. Export your data before closing.");
    }
  }, [ready, data, collapsed, model, dot]);
  useEffect(() => {
    document.documentElement.lang =
      ({ English: "en", French: "fr", Twi: "tw" } as Record<string, string>)[
        settings.language
      ] || "en";
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        settings.theme === "System"
          ? media.matches
            ? "Dark"
            : "White"
          : settings.theme;
    };
    apply();
    media.addEventListener("change", apply);
    document.documentElement.style.setProperty("--accent", "#0466C8");
    document.documentElement.style.setProperty(
      "--chat-size",
      settings.font + "px",
    );
    return () => media.removeEventListener("change", apply);
  }, [settings]);
  async function attach(files: FileList | File[], source?: string) {
    for (const f of Array.from(files))
      try {
        const a = await saveFile(f, !!temp, source);
        setUploads((prev) => [...prev, a]);
      } catch (e) {
        toast((e as Error).message);
      }
  }
  async function saveImport(files: FileList, source: string) {
    for (const file of Array.from(files))
      try {
        const a = await saveFile(file, false, source);
        setData((d) => ({
          ...d,
          imports: [a, ...d.imports],
          connections: { ...d.connections, [source]: Date.now() },
        }));
        toast("Imported to Library");
      } catch (e) {
        toast((e as Error).message);
      }
  }
  async function send(regen?: number, template?: string) {
    if (
      controller.current ||
      (regen === undefined && !template && !draft.trim() && !uploads.length)
    )
      return;
    if (regen !== undefined)
      current?.messages
        .slice(regen)
        .forEach((m) => m.files?.forEach((f) => forget(f.id)));
    const abort = new AbortController();
    controller.current = abort;
    const text = template || draft.trim(),
      cid = current?.id || uid();
    const messages: Message[] =
      regen === undefined
        ? [
            ...(current?.messages || []),
            {
              id: uid(),
              role: "user",
              sentAt: Date.now(),
              text,
              files: uploads,
            },
          ]
        : current!.messages.slice(0, regen);
    const chat: Chat = {
      ...current,
      id: cid,
      title:
        current?.title || text.slice(0, 72) || uploads[0]?.name || "New chat",
      messages,
      updated: Date.now(),
      assistant,
      project: project?.id,
      model,
    };
    if (temp) setTemp(chat);
    else {
      setData((prev) => ({
        ...prev,
        chats: [chat, ...prev.chats.filter((c) => c.id !== cid)],
        projects: prev.projects.map((p) =>
          p.id === chat.project ? { ...p, updated: chat.updated } : p,
        ),
        usage: [
          ...prev.usage.filter((t) => t > Date.now() - 604800000),
          Date.now(),
        ],
        uses: assistant
          ? { ...prev.uses, [assistant]: (prev.uses[assistant] || 0) + 1 }
          : prev.uses,
      }));
      if (!current) {
        setRoute("chat/" + cid);
        commitRoute("chat/" + cid);
      }
    }
    if (regen === undefined) {
      setDraft("");
      setUploads([]);
    }
    setBusy(cid);
    setPartial("");
    setPop(null);
    let response = "",
      assets: Attachment[] = [];
    try {
      const tools = privateChat || model === 5 ? [] : data.tools;
      const last = messages.at(-1)!;
      const command = last.text
        .match(/^\/(poster|ae|obj|lut|vision)\b/i)?.[1]
        .toLowerCase() ?? (/^(?:please\s+)?(?:create|make|design|generate|draw)\b.{0,65}\b(?:poster|flyer|flier|social media graphic)\b/i.test(last.text) && !/\b(?:website|html|tutorial|how to)\b/i.test(last.text) ? "poster" : undefined);
      if (command) {
        const pic = last.files?.find((f) => f.mime.startsWith("image/"));
        const photo = pic ? await getFile(pic.id) : undefined;
        if (command === "vision") {
          if (!photo)
            response =
              "Attach a photo or use Studio → Desktop to capture a screen.";
          else
            try {
              response = await vision(photo, last.text.slice(7), abort.signal);
            } catch {
              response =
                "No local vision response. Check Studio → Desktop for a running helper and an Ollama vision model.";
            }
        } else {
          const files =
            command === "poster"
              ? await poster(last.text.startsWith("/") ? last.text : last.text.replace(/^.*?\b(?:poster|flyer|flier|social media graphic)\b\s*(?:for\s+|about\s+|called\s+)?/i, ""), photo)
              : [
                  command === "ae"
                    ? afterEffects(last.text)
                    : command === "obj"
                      ? mesh(last.text)
                      : lut(last.text),
                ];
          for (const f of files) assets.push(await saveFile(f, !!temp));
          response =
            command === "poster"
              ? "Your 960 × 1200 poster has four raster layers. For editable text, save Poster.psd and Live-Type.jsx together, then run Live-Type.jsx in Photoshop through File → Scripts → Browse. Save the result as a new PSD."
              : command === "ae"
                ? "In After Effects, use File → Scripts → Run Script File to build your editable six-second title composition."
                : command === "obj"
                  ? "Import Ring.obj into Blender as a Wavefront mesh."
                  : "Load this .cube file in Premiere Pro through Lumetri Color.";
        }
      } else if (/^\/motion\b/i.test(last.text)) {
        const pic = last.files?.find((f) => f.mime.startsWith("image/")),
          sound = last.files?.find((f) => f.mime.startsWith("audio/"));
        try {
          setPartial("Rendering a five-second reveal…");
          const movie = await motion(
            last.text,
            pic ? await getFile(pic.id) : undefined,
            sound ? await getFile(sound.id) : undefined,
            abort.signal,
          );
          assets = [await saveFile(movie, !!temp)];
          response = "Your five-second reveal is ready.";
        } catch {
          response =
            "Recording failed. Keep this tab active in Chrome and use a supported image or audio file.";
        }
      } else if (
        model === 2 ||
        tools.some((t) => ["Image", "Illustrate"].includes(t))
      ) {
        const photo = last.files?.find((f) => f.mime.startsWith("image/"));
        const slot = /my face photo/i.test(last.text)
          ? 0
          : /my full[- ]length photo/i.test(last.text)
            ? 1
            : -1;
        const ref =
          !photo && slot >= 0 && !privateChat
            ? await getFile("reference-" + slot)
            : undefined;
        if (!photo && slot >= 0 && !ref)
          throw Error(
            "Add a reference photo in General or attach one directly.",
          );
        const input = photo ? await getFile(photo.id) : ref;
        if (photo && !input) throw Error("Missing image");
        try {
          const filter = last.text
            .match(/^\/filter\s+(mono|warm|bright|vivid)\b/i)?.[1]
            .toLowerCase();
          const file =
            filter && input
              ? await artwork(
                  last.text,
                  input,
                  (
                    {
                      mono: "grayscale(1)",
                      warm: "sepia(.3)",
                      bright: "brightness(1.18)",
                      vivid: "saturate(1.35)",
                    } as Record<string, string>
                  )[filter],
                )
              : await generate(last.text, input, abort.signal);
          assets = [await saveFile(file, !!temp)];
          response =
            filter && input
              ? "Filter applied."
              : "Your local model rendered this image.";
        } catch {
          response =
            "Image model unavailable. Open desktop Raina with the local Stable Diffusion API on port 7860. For offline filters, attach a photo and use /filter mono, warm, bright or vivid.";
        }
      } else
        response = await reply(
          {
            progress: setPartial,
            messages,
            model,
            settings: privateChat
              ? { ...settings, nickname: "", instructions: "", memory: false }
              : settings,
            assistant: privateChat ? undefined : assistant,
            instructions: privateChat ? "" : project?.instructions || "",
            files: [
              ...((!privateChat && project?.files) || []),
              ...(!privateChat && settings.memory ? messages : [last]).flatMap(
                (m) => m.files || [],
              ),
            ],
            tools,
          },
          abort.signal,
        );
      if (!abort.signal.aborted && !assets.length && model !== 5) {
        for (const file of sources(response))
          try {
            const output =
              file.type === "text/html" &&
              file.name ===
                sources(response).find((f) => f.type === "text/html")?.name
                ? await bundle(response).catch(() => file)
                : file;
            assets.push(await saveFile(output, !!temp));
          } catch {
            toast("File storage full. Your code is still in the reply.");
            break;
          }
      }
      if (abort.signal.aborted) return;
      changeChat(cid, {
        messages: [
          ...messages,
          { id: uid(), role: "assistant", text: response, files: assets },
        ],
      });
      if (tools.includes("Canvas")) {
        setCanvasText(response);
        setCanvas(true);
      }
      if (
        settings.alerts &&
        document.hidden &&
        "Notification" in window &&
        Notification.permission === "granted"
      )
        try {
          new Notification("Raina reply ready");
        } catch {}
      if ((voice || settings.readAloud) && "speechSynthesis" in window)
        speechSynthesis.speak(new SpeechSynthesisUtterance(response));
    } catch (e) {
      if (!abort.signal.aborted)
        toast("I couldn’t finish that. Please try again.");
    } finally {
      if (abort.signal.aborted) assets.forEach((f) => forget(f.id));
      if (controller.current === abort) {
        controller.current = null;
        setBusy("");
        setPartial("");
      }
    }
  }
  function share(c?: Chat, text?: string) {
    show(
      "Share",
      c?.id,
      text ||
        c?.messages
          .map(
            (m) =>
              (m.role === "user" ? "You" : models[c.model].name) +
              "\n" +
              m.text,
          )
          .join("\n\n") ||
        "Try Raina - Your AI Assistant",
    );
  }
  async function exportData() {
    const { zipSync, strToU8 } = await import("fflate");
    const entries: Record<string, Uint8Array> = {
      "raina-data.json": strToU8(JSON.stringify(data, null, 2)),
      "opk.json": strToU8(localStorage.getItem("opk.v1") || "[]"),
    };
    const files = [
      ...data.imports,
      ...data.projects.flatMap((p) => p.files),
      ...data.chats.flatMap((c) => c.messages.flatMap((m) => m.files || [])),
    ];
    for (const f of files) {
      const blob = await getFile(f.id);
      if (blob)
        entries[
          "files/" + f.id + "-" + f.name.replace(/[^a-zA-Z0-9._-]/g, "_")
        ] = new Uint8Array(await blob.arrayBuffer());
    }
    download(
      new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
        type: "application/zip",
      }),
      "raina-export.zip",
    );
  }
  return {
    data,
    patch,
    ready,
    backScreen,
    settingsPath,
    setSettingsPath,
    watchPlan,
    setWatchPlan,
    worldPage,
    setWorldPage,
    worldIndex,
    setWorldIndex,
    setTempSheet,
    modelSheet,
    setModelSheet,
    settings,
    prefs,
    route,
    page,
    id,
    go,
    isHome,
    hub,
    setHub,
    dot,
    openDot,
    returnHome,
    voiceButton,
    pinTool,
    pinShortcut,
    model,
    selectModel,
    current,
    assistant,
    project,
    openChat,
    changeChat,
    archive,
    remove,
    temp,
    personal,
    setPersonal,
    privateChat,
    collapsed,
    setCollapsed,
    drawer,
    setDrawer,
    query,
    setQuery,
    search,
    focusSearch,
    pop,
    setPop,
    toggle,
    modal,
    setModal,
    tab,
    setTab,
    show,
    settingsOpen,
    draft,
    setDraft,
    fill,
    input,
    uploads,
    setUploads,
    attach,
    saveImport,
    tool,
    busy,
    partial,
    send,
    stop,
    notice,
    toast,
    editing,
    setEditing,
    copy,
    share,
    exportData,
    voice,
    setVoice,
    canvas,
    setCanvas,
    canvasText,
    setCanvasText,
  };
}
export type Workspace = ReturnType<typeof useWorkspace>;
export const Context = createContext<Workspace | null>(null);
export const useRaina = () => useContext(Context)!;
