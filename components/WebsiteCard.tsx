import { useState, useEffect } from "react";
import { bundle, legacy } from "@/lib/webFiles";
import { download } from "@/lib/data";
import { Download, CodeXml, Monitor, Smartphone } from "lucide-react";
export function WebsiteCard({ answer }: { answer: string }) {
  const [file, set] = useState<File>(),
    [code, source] = useState(""),
    [mobile, size] = useState(false),
    [preview, toggle] = useState(true),
    [error, fail] = useState(false),
    [retry, run] = useState(0);
  useEffect(() => {
    let alive = true;
    fail(false);
    set(undefined);
    source("");
    bundle(answer)
      .then(async (f) => {
        const html = await f.text();
        if (alive) {
          set(f);
          source(html);
        }
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, [answer, retry]);
  return (
    <section
      className="my-3 rounded-2xl overflow-hidden border border-[var(--border)]"
      data-testid="website-card"
    >
      <div className="flex gap-3 items-center flex-wrap p-3 text-sm">
        <CodeXml size={18} />
        <strong className="mr-auto">{file?.name || "index.html"}</strong>
        <button onClick={() => toggle(!preview)}>
          {preview ? "Code" : "Preview"}
        </button>
        {preview && (
          <button
            aria-label={mobile ? "Desktop view" : "Phone view"}
            onClick={() => size(!mobile)}
          >
            {mobile ? <Monitor size={17} /> : <Smartphone size={17} />}
          </button>
        )}
        <button
          className="px-3 py-2 rounded-full bg-blue-600 text-white flex items-center gap-2 disabled:opacity-50"
          disabled={!file}
          onClick={() => file && download(file, file.name)}
        >
          <Download size={16} /> Download HTML
        </button>
      </div>
      {legacy(answer) && (
        <p className="px-3 text-xs">
          This older reply contained only a snippet. Previewing a complete
          sample portfolio instead.
        </p>
      )}
      {error ? (
        <div className="p-4">
          Unable to prepare the file.{" "}
          <button onClick={() => run((n) => n + 1)}>Retry</button>
          <pre className="overflow-auto">{answer}</pre>
        </div>
      ) : !file ? (
        <p className="p-4">Preparing preview…</p>
      ) : preview ? (
        <iframe
          title="Website preview"
          className="mx-auto block bg-white w-full"
          style={{ height: "min(55vh,540px)", maxWidth: mobile ? 375 : "100%" }}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          srcDoc={
            "<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; media-src data: blob:; form-action 'none'; base-uri 'none'\">" +
            code.replace(/^\s*<!doctype html>/i, "")
          }
        />
      ) : (
        <pre className="overflow-auto max-h-96 p-4 text-xs">{code}</pre>
      )}
    </section>
  );
}
