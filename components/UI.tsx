import { motion, useAnimationControls } from "motion/react";
import { createPortal } from "react-dom";
import { useRaina } from "@/lib/store";
import { useState, useRef, useEffect, useLayoutEffect, ReactNode } from "react";
import { LucideIcon, X, Check } from "lucide-react";
import { Attachment } from "@/lib/data";
import { getFile } from "@/lib/files";
export function Logo() {
  return (
    <svg aria-hidden className="size-9" viewBox="0 0 40 40">
      <rect width="40" height="40" rx="20" fill="var(--ink)" />
      <path
        fill="var(--paper)"
        fillRule="evenodd"
        d="M11 9H21C32 9 33 21 26 24L31 31H24.8L18.6 21H21C26 21 26 13.5 21 13.5H16.4V31H11Z"
      />
    </svg>
  );
}
export function Icon({
  label,
  icon: I,
  ...props
}: {
  label: string;
  icon: LucideIcon;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      {...props}
      className={"icon " + (props.className || "")}
    >
      <I />
    </button>
  );
}
export function Switch({
  label,
  on,
  click,
}: {
  label: string;
  on: boolean;
  click: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      role="switch"
      aria-checked={on}
      onClick={click}
      className="switch"
    >
      <i />
    </button>
  );
}
export function Popup({
  children,
  width = 240,
  up = false,
  right = false,
}: {
  children: ReactNode;
  width?: number;
  up?: boolean;
  right?: boolean;
}) {
  const { pop, setPop } = useRaina(),
    ref = useRef<HTMLDivElement>(null);
  const attach = pop?.name === "attach";
  const mobile = !attach && typeof window !== "undefined" && innerWidth < 768,
    controls = useAnimationControls();
  const suppress = useRef(false);
  const model = pop?.name === "models";
  const slide = { type: "spring", stiffness: 410, damping: 37 } as const;
  useEffect(() => {
    controls.start({ y: 0, opacity: 1, scale: 1, transition: slide });
  }, [controls]);
  async function closeSheet() {
    await controls.start({
      y: "105%",
      transition: { duration: 0.19, ease: "easeIn" },
    });
    setPop(null);
  }
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !pop || mobile) return;
    const pos = () => {
      const { rect: r } = pop,
        h = el.offsetHeight,
        w = el.offsetWidth;
      el.style.left =
        Math.max(
          10,
          Math.min(
            innerWidth - w - 10,
            right ? r.right - w : r.left - (attach ? 7 : 0),
          ),
        ) + "px";
      el.style.top =
        Math.max(
          8,
          Math.min(
            innerHeight - h - 10,
            up || (r.bottom + h + 8 > innerHeight && r.top > h)
              ? r.top - h + (attach ? 36 : -8)
              : r.bottom + 8,
          ),
        ) + "px";
    };
    pos();
    const ob = new ResizeObserver(pos);
    ob.observe(el);
    function outside(e: PointerEvent) {
      if (
        !el?.contains(e.target as Node) &&
        !(e.target as HTMLElement).closest("[data-pop]")
      )
        setPop(null);
    }
    function close() {
      setPop(null);
    }
    addEventListener("pointerdown", outside);
    addEventListener("resize", close);
    return () => {
      removeEventListener("pointerdown", outside);
      removeEventListener("resize", close);
      ob.disconnect();
    };
  }, [pop, setPop, right, up]);
  return createPortal(
    <>
      {mobile && (
        <motion.div
          className="fixed inset-0 z-40 bg-black/45"
          initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
          animate={{ opacity: 1, backdropFilter: "blur(6px)" }}
          transition={{ duration: 0.2 }}
          onClick={closeSheet}
        />
      )}
      <motion.div
        role="dialog"
        aria-label={model ? "Select model" : pop?.name}
        ref={ref}
        initial={
          mobile ? { y: "100%", opacity: 1 } : { scale: 0.96, opacity: 0, y: 4 }
        }
        animate={controls}
        onClickCapture={(e) => {
          if (suppress.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onDragStart={() => (suppress.current = true)}
        drag={mobile ? "y" : false}
        dragDirectionLock
        dragConstraints={{ top: 0 }}
        dragElastic={0.06}
        dragSnapToOrigin
        onDragEnd={(_, info) => {
          setTimeout(() => (suppress.current = false), 250);
          if (info.offset.y > 80 || info.velocity.y > 440) void closeSheet();
        }}
        className={
          "fixed z-50 flex flex-col overscroll-contain bg-[var(--paper)] text-[var(--ink)] overflow-auto shadow-xl " +
          (mobile
            ? "inset-x-0 bottom-0 max-h-[94dvh] rounded-t-[38px] px-4 pt-2 pb-[max(24px,env(safe-area-inset-bottom))] touch-pan-x "
            : "rounded-2xl border border-[var(--border)] p-1.5 max-h-[90vh] ") +
          (attach
            ? "popup-attach rounded-[34px]! p-3! origin-bottom-left"
            : model
              ? ""
              : "popup")
        }
        style={mobile ? {} : { width }}
      >
        {mobile && (
          <button
            aria-label="Dismiss"
            className="mx-auto flex w-20 min-h-4 justify-center items-start touch-none"
            onClick={closeSheet}
          >
            <span className="w-10 h-1 rounded-full bg-neutral-300" />
          </button>
        )}
        {children}
      </motion.div>
    </>,
    document.body,
  );
}
export function Dialog({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const { setModal } = useRaina(),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={() => setModal(null)}
      onClick={(e) => {
        if (e.target === ref.current) setModal(null);
      }}
      className={wide ? "wide" : ""}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.19 }}
      >
        <header>
          <h2>{title}</h2>
          <Icon icon={X} label="Close" onClick={() => setModal(null)} />
        </header>
        {children}
      </motion.div>
    </dialog>
  );
}
export function Thumb({ file }: { file: Attachment }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let url = "",
      gone = false;
    getFile(file.id).then((blob) => {
      if (blob && !gone) {
        url = URL.createObjectURL(blob);
        setSrc(url);
      }
    });
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file.id]);
  return src ? (
    file.mime.startsWith("video") ? (
      <video controls src={src} />
    ) : (
      <img src={src} alt={file.name} />
    )
  ) : null;
}
export function Rename({ id, title }: { id: string; title: string }) {
  const { changeChat, setEditing } = useRaina(),
    cancel = useRef(false);
  return (
    <form
      className="rename"
      onSubmit={(e) => {
        e.preventDefault();
        e.currentTarget.querySelector("input")?.blur();
      }}
    >
      <input
        aria-label="Chat title"
        autoFocus
        defaultValue={title}
        maxLength={150}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            cancel.current = true;
            setEditing("");
          }
        }}
        onBlur={(e) => {
          if (!cancel.current && e.target.value.trim())
            changeChat(id, { title: e.target.value.trim() });
          setEditing("");
        }}
      />
      <button onMouseDown={(e) => e.preventDefault()}>
        <Check />
      </button>
    </form>
  );
}
