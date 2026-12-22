import { WebsiteCard, LiveWebsite } from "./WebsiteCard";
import { legacy, sampleIntro } from "@/lib/webFiles";
import { Artifact } from "./RainaTools";
import { PromptBubble } from "./PromptActions";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import Prism from "prismjs";
import {
  Copy,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Share,
  Ellipsis,
  Download,
  PenLine,
  File,
  Flag,
  PanelsTopLeft,
} from "lucide-react";
import { Icon, Thumb, Popup } from "./UI";
import { Message, Attachment, download } from "@/lib/data";
import { getFile } from "@/lib/files";
import { useRaina } from "@/lib/store";
export function highlight(text: string, lang: string) {
  return Prism.highlight(
    text,
    Object.hasOwn(Prism.languages, lang) &&
      typeof Prism.languages[lang] === "object"
      ? Prism.languages[lang]
      : Prism.languages.plain,
    lang,
  );
}
export function CodeBlock({ text, lang }: { text: string; lang: string }) {
  const r = useRaina();
  return (
    <div className="code">
      <div>
        <span>{lang}</span>
        <button onClick={() => r.copy(text)}>
          <Copy />
          Copy
        </button>
      </div>
      <pre>
        <code dangerouslySetInnerHTML={{ __html: highlight(text, lang) }} />
      </pre>
    </div>
  );
}
export function FileView({ f }: { f: Attachment }) {
  const r = useRaina();
  return f.mime.startsWith("image/") ? (
    <div className="photo">
      <Thumb file={f} />
      <div>
        <Icon
          label="Download"
          icon={Download}
          onClick={async () => {
            const b = await getFile(f.id);
            if (b) download(b, f.name);
          }}
        />
        <Icon
          label="Edit"
          icon={PenLine}
          onClick={() => r.setModal({ name: "Edit image", file: f })}
        />
      </div>
    </div>
  ) : (
    <button
      className="pill"
      onClick={() => r.setModal({ name: "File details", file: f })}
    >
      <File />
      <span className="truncate">{f.name}</span>
    </button>
  );
}
export default function ChatMessage({
  m,
  index,
  stream = false,
}: {
  m: Message;
  index: number;
  stream?: boolean;
}) {
  const r = useRaina(),
    c = r.current!;
  function vote(n: number) {
    r.changeChat(c.id, {
      messages: c.messages.map((a) =>
        a.id === m.id ? { ...a, vote: a.vote === n ? 0 : n } : a,
      ),
    });
  }
  if (m.role === "user")
    return (
      <div className="userMsg">
        {m.files?.map((f) => (
          <FileView key={f.id} f={f} />
        ))}
        {m.text && <PromptBubble message={m} />}
      </div>
    );
  const start = /^(?:[ \t]{0,3}\x60{3}(?:[\w.-]+\.)?html5?[^\n]*\n|[ \t]*(?=<!doctype\s+html\b|<html\b))/im.exec(m.text);
  const html = start && m.text.slice(start.index + start[0].length).split(/^\s*\x60{3}/m)[0].trim();
  if (stream && html) return <article className="answer"><div className="min-w-0 flex-1"><LiveWebsite html={html} /></div></article>;
  const web =
    !stream &&
    (/^[ \t]{0,3}\x60{3}(?:[\w.-]+\.)?html5?(?:[ \t]+(?:filename=)?[\w.-]+)?[ \t]*\r?\n[\s\S]*?^[ \t]{0,3}\x60{3}[ \t]*\r?$/im.test(
      m.text,
    ) ||
      (/^\s*(?:<!doctype\s+html\b|<html\b)/i.test(m.text) &&
        /<\/html>\s*$/i.test(m.text)));
  const recovered = !stream && !web && html && /<[a-z]/i.test(html);
  const visible = recovered ? m.text.slice(0, start!.index) : web
    ? legacy(m.text)
      ? ""
      : m.text.startsWith(sampleIntro)
        ? sampleIntro
        : m.text
            .replace(
              /^[ \t]{0,3}\x60{3}(?:[\w.-]+\.)?html5?[^\n]*\n[\s\S]*?^[ \t]{0,3}\x60{3}[ \t]*\r?$/gim,
              "",
            )
            .replace(/^\s*(?:<!doctype\s+html\b|<html\b)[\s\S]*$/i, "")
    : m.text;
  return (
    <article className="answer">
      <div className="min-w-0 flex-1">
        <div
          className={
            r.dot
              ? "markdown rounded-[24px] bg-[var(--soft)] p-4! w-fit max-w-[88%] [&>*:last-child]:mb-0!"
              : "markdown"
          }
        >
          <Markdown
            remarkPlugins={[gfm]}
            components={{
              pre: ({ children }) => <>{children}</>,
              code: ({ children, className }) =>
                className || String(children).endsWith("\n") ? (
                  <CodeBlock
                    text={String(children).replace(/\n$/, "")}
                    lang={className?.replace("language-", "") || "text"}
                  />
                ) : (
                  <code>{children}</code>
                ),
              a: ({ href, children }) => (
                <a target="_blank" rel="noreferrer" href={href}>
                  {children}
                </a>
              ),
              img: ({ alt }) => <span>{alt}</span>,
              table: ({ children }) => (
                <div className="overflow-auto">
                  <table>{children}</table>
                </div>
              ),
            }}
          >
            {visible}
          </Markdown>
        </div>
        {web && <WebsiteCard answer={m.text} />}
        {recovered && <><p>Partial HTML preview · Check the source before using it.</p><WebsiteCard answer={"\x60\x60\x60html\n" + html + "\n\x60\x60\x60"} /></>}
        {m.files
          ?.filter((f) => !web || f.mime !== "text/html")
          .map((f) =>
            f.mime.startsWith("image/") ? (
              <FileView key={f.id} f={f} />
            ) : (
              <Artifact key={f.id} file={f} siblings={m.files!} />
            ),
          )}
        {!stream && (
          <div className="actions">
            <Icon
              label="Copy response"
              icon={Copy}
              onClick={() => r.copy(m.text)}
            />
            <Icon
              label="Like"
              aria-pressed={m.vote === 1}
              icon={ThumbsUp}
              onClick={() => vote(1)}
            />
            <Icon
              aria-pressed={m.vote === -1}
              label="Dislike"
              icon={ThumbsDown}
              onClick={() => vote(-1)}
            />
            <Icon
              icon={RefreshCw}
              label="Regenerate"
              disabled={!!r.busy}
              onClick={() =>
                index === c.messages.length - 1
                  ? r.send(index)
                  : r.show("Regenerate response", String(index))
              }
            />
            <Icon
              icon={Share}
              label="Share response"
              onClick={() => r.share(c, m.text)}
            />
            <Icon
              data-pop
              icon={Ellipsis}
              label="More actions"
              onClick={(e) => r.toggle("answer", e, m.id)}
            />
          </div>
        )}
        {r.pop?.name === "answer" && r.pop.id === m.id && (
          <Popup up>
            <button
              onClick={() => {
                r.setCanvasText(m.text);
                r.setCanvas(true);
                r.setPop(null);
              }}
            >
              <PanelsTopLeft />
              Edit in Canvas
            </button>
            <button onClick={() => r.show("Report", c.id)}>
              <Flag />
              Report
            </button>
          </Popup>
        )}
      </div>
    </article>
  );
}
