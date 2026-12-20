import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Copy, Share2, FileText } from "lucide-react";
import { useRaina } from "@/lib/store";
import type { Message } from "@/lib/data";

export function PromptBubble({ message }: { message: Message }) {
  const r = useRaina();
  const timer = useRef(0),
    start = useRef([0, 0]);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);
  function open(y: number) {
    cancel();
    r.setModal({
      name: "Prompt actions",
      text: message.text,
      sentAt: message.sentAt,
      anchor: y,
    });
  }
  return (
    <div
      className="prompt-bubble"
      role="button"
      tabIndex={0}
      aria-haspopup="dialog"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return cancel();
        const { clientX: x, clientY: y } = e;
        start.current = [x, y];
        cancel();
        timer.current = window.setTimeout(() => open(y), 460);
      }}
      onPointerMove={(e) => {
        if (
          Math.hypot(
            e.clientX - start.current[0],
            e.clientY - start.current[1],
          ) > 9
        )
          cancel();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onContextMenu={(e) => {
        e.preventDefault();
        open(e.clientY);
      }}
      onKeyDown={(e) => {
        if (["Enter", " ", "ContextMenu"].includes(e.key)) {
          e.preventDefault();
          open(e.currentTarget.getBoundingClientRect().bottom);
        }
      }}
    >
      {message.text}
    </div>
  );
}
function stamp(time: number) {
  const date = new Date(time),
    now = new Date();
  const day =
    date.toDateString() === now.toDateString()
      ? "Today"
      : date.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year:
            date.getFullYear() === now.getFullYear() ? undefined : "numeric",
        });
  return (
    day +
    ", " +
    date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  );
}
export function PromptActions() {
  const r = useRaina(),
    { name, text = "", sentAt, anchor = 0 } = r.modal!;
  const dialog = useRef<HTMLDialogElement>(null);
  const reading = name === "Select text";
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const close = () => r.setModal(null);
  const y = Math.max(
    12,
    Math.min(anchor + 10, (window.visualViewport?.height ?? innerHeight) - 225),
  );
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        close();
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    r.share(undefined, text);
  }
  return (
    <dialog
      className={"prompt-dialog " + (reading ? "reader" : "actions-menu")}
      ref={dialog}
      aria-label={name}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      {reading ? (
        <motion.section
          key="read"
          initial={{ x: 26, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 350, damping: 32 }}
        >
          <header>
            <button aria-label="Back" onClick={close}>
              <ArrowLeft size={23} />
            </button>
            <strong>Select text</strong>
          </header>
          <p dir="auto">{text}</p>
        </motion.section>
      ) : (
        <motion.section
          key="menu"
          style={{ top: y }}
          initial={{ opacity: 0, scale: 0.84, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 490, damping: 32 }}
        >
          {sentAt && (
            <time dateTime={new Date(sentAt).toISOString()}>
              {stamp(sentAt)}
            </time>
          )}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              close();
              void r.copy(text);
            }}
          >
            <Copy />
            Copy
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => r.show("Select text", undefined, text)}
          >
            <FileText />
            Select text
          </motion.button>
          <motion.button whileTap={{ scale: 0.96 }} onClick={share}>
            <Share2 />
            Share prompt
          </motion.button>
        </motion.section>
      )}
    </dialog>
  );
}
