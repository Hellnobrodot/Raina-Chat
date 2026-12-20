"use client";
import Aether from "@/components/Aether";
import { useRef, useEffect } from "react";
import {
  animate,
  motion,
  MotionConfig,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "motion/react";
import { Context, useWorkspace, useRaina } from "@/lib/store";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import Chat from "@/components/Chat";
import { BottomNav, Hub, useNavigation } from "@/components/Navigation";
import { Library, Explore, Projects, Sora } from "@/components/Pages";
import Modals from "@/components/Modals";
import { Logo } from "@/components/UI";
function Screen() {
  const r = useRaina(),
    { navigate, index } = useNavigation(),
    suppress = useRef(0),
    gesture = useRef(""),
    progress = useMotionValue(0),
    direction = useRef(1);
  const offset = useMotionValue(0),
    pan = useSpring(offset, { stiffness: 520, damping: 42 }),
    reduced = useReducedMotion();
  function settle(open: boolean) {
    return animate(
      progress,
      open ? 1 : 0,
      reduced
        ? { duration: 0 }
        : { type: "spring", stiffness: 380, damping: 36 },
    );
  }
  useEffect(() => {
    const animation = settle(r.drawer);
    return () => animation.stop();
  }, [r.drawer, reduced, progress]);
  function swipe(
    x: number,
    dx: number,
    dy: number,
    v: number,
    end: boolean,
    cancel = false,
  ) {
    if (
      (r.dot && !r.drawer && !r.hub) ||
      r.modal ||
      r.pop ||
      innerWidth >= 1024
    )
      cancel = true;
    if (!gesture.current && !cancel) {
      if (Math.abs(dy) > Math.abs(dx)) gesture.current = "ignore";
      else if (Math.abs(dx) > 3)
        gesture.current =
          r.drawer || (dx > 0 && (x < 65 || (index === 0 && r.isHome)))
            ? "drawer"
            : "tabs";
    }
    const mode = gesture.current;
    if (!end) {
      if (cancel) return;
      if (mode === "drawer") {
        progress.stop();
        progress.set(
          Math.min(
            1,
            Math.max(
              0,
              Number(r.drawer) + dx / (innerWidth < 768 ? innerWidth : 350),
            ),
          ),
        );
      } else if (mode === "tabs" && !reduced)
        offset.set(Math.max(-80, Math.min(80, dx * 0.45)));
      return;
    }
    gesture.current = "";
    offset.set(0);
    if (mode === "drawer" || mode === "tabs") {
      suppress.current = performance.now() + 350;
    }
    const projected =
      Math.abs(dx) > 100
        ? dx
        : dx + Math.max(-100, Math.min(100, (v || 0) * 0.14));
    if (mode === "drawer") {
      const open = cancel
        ? r.drawer
        : r.drawer
          ? projected > -72
          : projected > 72;
      if (open === r.drawer) settle(open);
      else r.setDrawer(open);
    } else if (
      !cancel &&
      mode === "tabs" &&
      Math.abs(projected) > 80 &&
      innerWidth < 768
    ) {
      direction.current = projected < 0 ? 1 : -1;
      if (projected > 0 && index === 0) r.go();
      else if (!r.busy || (index === 1 && projected < 0))
        navigate(Math.max(0, Math.min(2, index + direction.current)));
    }
  }
  useEffect(() => {
    const native = (event: Event) => {
      const { x, dx, dy, v, end, cancel } = (event as CustomEvent).detail;
      swipe(x, dx, dy, v, end, cancel);
    };
    window.addEventListener("raina-pan", native);
    return () => window.removeEventListener("raina-pan", native);
  });
  const name = r.hub ? "more" : r.dot ? "aether" : r.isHome ? "home" : r.page;
  return (
    <motion.div
      className="fixed inset-x-0 flex overflow-hidden"
      style={{ height: "var(--vh,100dvh)", top: "var(--offset,0px)" }}
      onClickCapture={(e) => {
        if (e.detail && performance.now() < suppress.current) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      onPointerDownCapture={(e) => {
        suppress.current = 0;
        gesture.current = (e.target as Element).closest(
          "pre,[data-swipe],textarea,input,select,table,.tabs,.popup,dialog,[contenteditable=true]",
        )
          ? "ignore"
          : "";
      }}
      onPan={(e, i) => {
        if (!navigator.userAgent.includes("RainaNative/"))
          swipe(
            i.point.x - i.offset.x,
            i.offset.x,
            i.offset.y,
            i.velocity.x,
            false,
          );
      }}
      onPanEnd={(e, i) => {
        if (!navigator.userAgent.includes("RainaNative/"))
          swipe(
            i.point.x - i.offset.x,
            i.offset.x,
            i.offset.y,
            i.velocity.x,
            true,
            e.type === "pointercancel",
          );
      }}
    >
      <Sidebar progress={progress} />
      <main
        inert={r.drawer}
        className="max-lg:touch-pan-y flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden"
      >
        <motion.div style={{ x: pan }} className="relative min-h-0 flex-1">
          <AnimatePresence initial={false} custom={direction.current}>
            <motion.div
              key={name}
              custom={direction.current}
              variants={{
                enter: (s: number) => ({
                  x: 65 * s,
                  opacity: 0,
                  filter: reduced ? "none" : "blur(9px)",
                }),
                active: { x: 0, opacity: 1, filter: "blur(0px)" },
                leave: (s: number) => ({
                  x: -48 * s,
                  opacity: 0,
                  filter: reduced ? "none" : "blur(7px)",
                }),
              }}
              transition={{ duration: 0.23, ease: [0.22, 0.8, 0.25, 1] }}
              initial="enter"
              animate="active"
              exit="leave"
              className="absolute inset-0 flex flex-col min-w-0"
            >
              {r.hub ? (
                <Hub />
              ) : (
                <>
                  <TopBar />
                  {r.dot ? (
                    <Aether />
                  ) : r.isHome ? (
                    <Chat />
                  ) : (
                    <div className="touch-pan-y overflow-y-auto flex-1 min-h-0">
                      <div className="page" key={r.route}>
                        {r.page === "library" || r.page === "images" ? (
                          <Library />
                        ) : r.page === "sora" ? (
                          <Sora />
                        ) : r.page === "explore" ? (
                          <Explore />
                        ) : (
                          <Projects />
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
        <BottomNav />
      </main>
      {r.modal && <Modals key={r.modal.name} />}
      {r.notice && (
        <div
          role="status"
          className="pointer-events-none fixed z-[70] bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-[var(--ink)] text-[var(--paper)] px-5 py-3 text-center w-max max-w-[90vw]"
        >
          {r.notice}
        </div>
      )}
    </motion.div>
  );
}
export default function App() {
  const r = useWorkspace();
  useEffect(() => {
    const vv = window.visualViewport;
    function resize() {
      if (vv && vv.scale === 1) {
        document.documentElement.style.setProperty("--vh", vv.height + "px");
        document.documentElement.style.setProperty(
          "--offset",
          vv.offsetTop + "px",
        );
      }
    }
    resize();
    vv?.addEventListener("resize", resize);
    vv?.addEventListener("scroll", resize);
    return () => {
      vv?.removeEventListener("resize", resize);
      vv?.removeEventListener("scroll", resize);
    };
  }, []);
  if (r.data.loggedOut)
    return (
      <div className="empty h-dvh">
        <Logo />
        <h1>Raina</h1>
        <p>Your local workspace is signed out.</p>
        <button
          className="primary"
          onClick={() => r.patch({ loggedOut: false })}
        >
          Continue with local profile
        </button>
      </div>
    );
  return (
    <MotionConfig reducedMotion="user">
      <Context.Provider value={r}>
        <Screen />
      </Context.Provider>
    </MotionConfig>
  );
}
