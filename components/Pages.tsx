import { useState, useEffect, useRef } from "react";
import {
  Search,
  FileText,
  MessageSquare,
  FolderClosed,
  Plus,
  UploadCloud,
  FolderOpen,
  X,
  Download,
  Play,
  Pause,
  Film,
} from "lucide-react";
import { useRaina } from "@/lib/store";
import {
  assistants,
  date,
  uid,
  download,
  Project,
  Attachment,
} from "@/lib/data";
import { forget, saveFile } from "@/lib/files";
import { paint } from "@/lib/studio";
import { Icon, Thumb } from "./UI";
function Tabs({
  items,
  value,
  choose,
}: {
  items: string[];
  value: string;
  choose: (v: string) => void;
}) {
  return (
    <div className="tabs">
      {items.map((s) => (
        <button
          key={s}
          className={s === value ? "selected" : ""}
          onClick={() => choose(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
export function Library() {
  const r = useRaina(),
    [tab, setTab] = useState(r.page === "images" ? "Images" : "All");
  const files = [
    ...r.data.imports,
    ...r.data.projects.flatMap((p) => p.files),
    ...r.data.chats.flatMap((c) => c.messages.flatMap((m) => m.files || [])),
  ];
  const items = [
    ...files.map((f) => ({
      id: f.id,
      title: f.name,
      time: f.date,
      kind: f.mime.startsWith("image/") ? "Images" : "Files",
      file: f,
    })),
    ...r.data.chats.map((c) => ({
      id: c.id,
      title: c.title,
      time: c.updated,
      kind: "Chats",
      file: null,
    })),
  ]
    .filter((a) => tab === "All" || a.kind === tab)
    .sort((a, b) => b.time - a.time);
  return (
    <>
      <h1>Library</h1>
      <Tabs
        items={["All", "Images", "Files", "Chats"]}
        value={tab}
        choose={setTab}
      />
      <div className="gridcards">
        {items.map(({ id, title, time, file, kind }) => (
          <button
            key={id}
            onClick={() =>
              file
                ? r.setModal({ name: "File details", file })
                : r.show("Chat details", id)
            }
          >
            <div className="thumbnail">
              {kind === "Images" && file ? (
                <Thumb file={file} />
              ) : file ? (
                <FileText />
              ) : (
                <MessageSquare />
              )}
            </div>
            <b className="truncate block">{title}</b>
            <small>{date(time)}</small>
          </button>
        ))}
      </div>
      {!items.length && (
        <p>
          No saved {tab.toLowerCase()} yet. Attach a file to a chat to save it
          here.
        </p>
      )}
    </>
  );
}
export function Explore() {
  const r = useRaina(),
    [tab, setTab] = useState("Featured"),
    [q, setQ] = useState("");
  const cards = assistants.filter(
    (a) =>
      (tab === "Featured" || a.cat === tab) &&
      (a.name + " " + a.desc).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <h1>Explore Rainas</h1>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Search Rainas"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <Tabs
        items={["Featured", "Writing", "Productivity", "Coding", "Education"]}
        value={tab}
        choose={setTab}
      />
      <div className="gridcards">
        {cards.map(({ name, desc, icon: I }) => (
          <button
            key={name}
            onClick={() =>
              r.go(
                "assistant/" + encodeURIComponent(name),
                name === "Frontend Builder" ? 1 : 0,
              )
            }
          >
            <div className="tile">
              <I />
            </div>
            <h2>{name}</h2>
            <p>{desc}</p>
            <small>By Raina · {r.data.uses[name] || 0} uses</small>
          </button>
        ))}
      </div>
      {!cards.length && <p>No Rainas match your search.</p>}
    </>
  );
}
export function ProjectForm() {
  const r = useRaina();
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          title = String(f.get("name")).trim();
        if (!title) return;
        const project: Project = {
          id: uid(),
          title,
          description: String(f.get("description")),
          updated: Date.now(),
          instructions: "",
          files: [],
        };
        r.patch({ projects: [project, ...r.data.projects] });
        r.go("project/" + project.id);
      }}
    >
      <label>
        Project name
        <input name="name" autoFocus maxLength={90} required />
      </label>
      <label>
        Description
        <textarea name="description" maxLength={300} />
      </label>
      <button className="primary">Create project</button>
    </form>
  );
}
export function Projects() {
  const r = useRaina(),
    p = r.project,
    projects = r.data.projects;
  const chats = (id: string) =>
    r.data.chats.filter((c) => c.project === id && !c.archived);
  if (!p)
    return (
      <>
        <div className="spread">
          <h1>Projects</h1>
          <button className="primary" onClick={() => r.show("New project")}>
            <Plus />
            New project
          </button>
        </div>
        {!projects.length && (
          <div className="empty">
            <FolderOpen />
            <h2>Keep related chats together</h2>
            <p>Create a project with its own files and instructions.</p>
          </div>
        )}
        <div className="gridcards">
          {[...projects]
            .sort((a, b) => b.updated - a.updated)
            .map((pr) => (
              <button key={pr.id} onClick={() => r.go("project/" + pr.id)}>
                <div className="tile">
                  <FolderClosed />
                </div>
                <h2>{pr.title}</h2>
                <p>{pr.description}</p>
                <small>
                  {chats(pr.id).length} chats · Updated {date(pr.updated)}
                </small>
              </button>
            ))}
        </div>
      </>
    );
  function update(update: Partial<Project>) {
    r.patch({
      projects: projects.map((pr) =>
        pr.id === p?.id ? { ...pr, ...update, updated: Date.now() } : pr,
      ),
    });
  }
  async function add(files: FileList) {
    const saved: Attachment[] = [];
    for (const file of Array.from(files))
      try {
        saved.push(await saveFile(file));
      } catch (e) {
        r.toast((e as Error).message);
      }
    update({ files: [...p!.files, ...saved] });
  }
  return (
    <>
      <button className="link" onClick={() => r.go("projects")}>
        All projects
      </button>
      <h1>{p.title}</h1>
      <p>{p.description}</p>
      <div className="project">
        <section className="stack">
          <div className="spread">
            <h2>Chats</h2>
            <button
              className="primary"
              onClick={() => r.go("project/" + p.id + "/new")}
            >
              <Plus />
              New Chat
            </button>
          </div>
          {chats(p.id).map((c) => (
            <button key={c.id} className="pill" onClick={() => r.openChat(c)}>
              <MessageSquare />
              {c.title}
            </button>
          ))}
        </section>
        <section className="stack">
          <label>
            Custom Instructions
            <textarea
              placeholder="How should Raina help with this project?"
              value={p.instructions}
              onChange={(e) => update({ instructions: e.target.value })}
            />
          </label>
          <h2>Files</h2>
          <label
            className="upload"
            onDrop={(e) => {
              e.preventDefault();
              add(e.dataTransfer.files);
            }}
            onDragOver={(e) => e.preventDefault()}
          >
            <UploadCloud />
            Drop files or click to upload
            <input
              type="file"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) add(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          {p.files.map((f) => (
            <div className="spread" key={f.id}>
              <button
                className="truncate"
                onClick={() => r.setModal({ name: "File details", file: f })}
              >
                {f.name}
              </button>
              <Icon
                icon={X}
                label="Remove file"
                onClick={() => {
                  forget(f.id);
                  update({ files: p.files.filter((a) => a.id !== f.id) });
                }}
              />
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
export function RainaMotion() {
  const r = useRaina(),
    ref = useRef<HTMLCanvasElement>(null),
    [playing, setPlaying] = useState(true),
    [saving, setSaving] = useState(false),
    [title, setTitle] = useState("Blue hour");
  useEffect(() => {
    let id = 0;
    const draw = (n: number) => {
      if (!ref.current) return;
      paint(ref.current.getContext("2d")!, title, (n * Math.PI) / 3000);
      if (playing) id = requestAnimationFrame(draw);
    };
    draw(0);
    return () => cancelAnimationFrame(id);
  }, [playing, title]);
  function record() {
    try {
      const stream = ref.current!.captureStream(30),
        rec = new MediaRecorder(stream),
        chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        download(
          new Blob(chunks, { type: rec.mimeType }),
          "raina-motion." + (rec.mimeType.includes("mp4") ? "mp4" : "webm"),
        );
        setSaving(false);
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      setSaving(true);
      setPlaying(true);
      setTimeout(() => rec.stop(), 6000);
    } catch {
      r.toast("Video recording requires a compatible browser.");
    }
  }
  return (
    <div className="stack">
      <h1 className="flex items-center gap-2">
        <img src="/icon.svg" alt="" width={32} className="rounded-lg" />
        Raina Motion
      </h1>
      <p>Make a six-second animated title card.</p>
      <canvas
        className="w-full rounded-2xl"
        ref={ref}
        width={1280}
        height={720}
      />
      <label>
        Video title
        <input
          value={title}
          maxLength={52}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <div className="spread">
        <button
          className="pill"
          disabled={saving}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : "Play"}
        </button>
        <button className="primary" disabled={saving} onClick={record}>
          {saving ? <Film /> : <Download />}
          {saving ? "Recording…" : "Export video"}
        </button>
      </div>
    </div>
  );
}
