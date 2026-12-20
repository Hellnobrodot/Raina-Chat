import { useRef, useEffect, useState } from "react";
import { motion } from "motion/react";
import { WarningCircleIcon } from "@phosphor-icons/react/WarningCircle";
export function useCaution() {
  const [choice, show] = useState<{
    title: string;
    body: string;
    accept: string;
  }>();
  const dialog = useRef<HTMLDialogElement>(null),
    resolve = useRef<((v: boolean) => void) | null>(null);
  useEffect(
    () => () => {
      resolve.current?.(false);
    },
    [],
  );
  useEffect(() => {
    if (choice) dialog.current?.showModal();
  }, [choice]);
  function ask(title: string, body: string, accept = "Confirm") {
    return new Promise<boolean>((done) => {
      if (resolve.current) return done(false);
      resolve.current = done;
      show({ title, body, accept });
    });
  }
  function finish(yes: boolean) {
    resolve.current?.(yes);
    resolve.current = null;
    dialog.current?.close();
    show(undefined);
  }
  return {
    ask,
    sheet: choice && (
      <dialog
        data-swipe
        className="caution"
        ref={dialog}
        onCancel={() => finish(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) finish(false);
        }}
        aria-label={choice.title}
      >
        <motion.div
          initial={{ y: 50, opacity: 0.35 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", damping: 28, stiffness: 345 }}
        >
          <WarningCircleIcon weight="fill" size={34} />
          <h2>{choice.title}</h2>
          <p>{choice.body}</p>
          <button className="approve" onClick={() => finish(true)}>
            {choice.accept}
          </button>
          <button onClick={() => finish(false)}>Cancel</button>
        </motion.div>
      </dialog>
    ),
  };
}
export function Buddy({ name }: { name: string }) {
  const hero = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = hero.current!;
    function follow(e: PointerEvent) {
      const r = el.querySelector(".doll")!.getBoundingClientRect();
      el.style.setProperty(
        "--x",
        Math.max(-1, Math.min(1, (e.clientX - r.left - r.width * 0.5) / 120)) *
          16 +
          "%",
      );
      el.style.setProperty(
        "--y",
        Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * 0.47) / 140)) *
          15 +
          "%",
      );
    }
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerdown", follow);
    return () => {
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerdown", follow);
    };
  }, []);
  return (
    <div className="buddy" ref={hero}>
      <div>
        <span>Welcome to</span>
        <h1>AETHER</h1>
        <p>Another world, {name}.</p>
      </div>
      <div className="doll" aria-hidden>
        <i />
        <i />
      </div>
    </div>
  );
}
