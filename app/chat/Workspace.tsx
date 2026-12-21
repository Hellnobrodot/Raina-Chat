"use client";
import { useRelease } from "@/lib/useRelease";
import Aether from "@/components/Aether";
import { useRef, useEffect, useLayoutEffect, useState } from "react";
import {
  animate,
  motion,
  MotionConfig,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { Context, useWorkspace, useRaina } from "@/lib/store";
import Sidebar from "@/components/Sidebar";
import { PromptActions } from "@/components/PromptActions";
import TopBar from "@/components/TopBar";
import Chat from "@/components/Chat";
import { BottomNav, Hub, useNavigation } from "@/components/Navigation";
import { Library, Explore, Projects, RainaMotion } from "@/components/Pages";
import Modals from "@/components/Modals";
import { Logo } from "@/components/UI";
function Screen() {
  useRelease();
  const r = useRaina(),
    { navigate, index } = useNavigation(),
    suppress = useRef(0),
    gesture = useRef(""),
    progress = useMotionValue(0),
    rail = useRef<HTMLDivElement>(null);
  const pan = useMotionValue(0),
    reduced = useReducedMotion();
  const [preview, previewTab] = useState(-1);
  const previous = useRef(index);
  function snap() {
    pan.stop();
    animate(pan, -index * (rail.current?.clientWidth || innerWidth), {
      type: "spring",
      stiffness: 480,
      damping: 42,
      onComplete: () => previewTab(-1),
    });
  }
  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = index;
    if (old === index) return;
    if (reduced || innerWidth >= 768 || Math.abs(old - index) > 1) {
      pan.stop();
      pan.set(-index * (rail.current?.clientWidth || innerWidth));
      previewTab(-1);
      return;
    }
    previewTab(old);
    snap();
  }, [index]);
  useLayoutEffect(() => {
    const element = rail.current!;
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === element.clientWidth) return;
      width = element.clientWidth;
      pan.jump(-previous.current * width);
      previewTab(-1);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [pan]);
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
      (r.dot &&
        !r.drawer &&
        !r.hub &&
        !!document.querySelector("[data-world-detail]")) ||
      r.modal ||
      r.pop ||
      innerWidth >= 1024
    )
      cancel = true;
    if (!gesture.current && !cancel) {
      if (Math.abs(dy) > Math.abs(dx)) gesture.current = "ignore";
      else if (Math.abs(dx) > 3)
        gesture.current =
          dx > 0 && x < 48 && !r.drawer && (index !== 0 || r.route !== "new")
            ? "back"
            : r.drawer || (dx > 0 && index === 0 && r.route === "new")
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
      } else if (mode === "tabs" && innerWidth < 768 && !reduced) {
        const target = index - Math.sign(dx);
        if (target >= 0 && target <= 2) {
          pan.stop();
          previewTab(target);
          pan.set(
            -index * innerWidth +
              Math.sign(dx) * Math.min(innerWidth, Math.abs(dx)),
          );
        } else pan.set(-index * (rail.current?.clientWidth || innerWidth));
      }
      return;
    }
    gesture.current = "";

    if (mode === "back") {
      if (!cancel && dx > 72) r.backScreen();
      return;
    }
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
      const direction = projected < 0 ? 1 : -1;
      if (projected > 0 && index === 0) r.backScreen();
      else if (index + direction >= 0 && index + direction <= 2)
        navigate(Math.max(0, Math.min(2, index + direction)));
      else snap();
    } else if (mode === "tabs") snap();
  }
  useEffect(() => {
    const native = (event: Event) => {
      const { x, dx, dy, v, end, cancel } = (event as CustomEvent).detail;
      swipe(x, dx, dy, v, end, cancel);
    };
    window.addEventListener("raina-pan", native);
    return () => window.removeEventListener("raina-pan", native);
  });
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
        <motion.div
          ref={rail}
          style={{ x: pan }}
          className="relative min-h-0 flex-1"
        >
          {[0, 1, 2].map((tab) =>
            tab !== index && tab !== preview ? null : (
              <div
                key={tab}
                data-aether-home={
                  tab === 1 && r.worldIndex < 0 ? "yes" : undefined
                }
                inert={tab !== index}
                aria-hidden={tab !== index}
                className="absolute inset-0 flex flex-col min-w-0 overflow-hidden bg-[var(--paper)]"
                style={{
                  transform: "translateX(" + tab * 100 + "%)",
                }}
              >
                {tab === 2 ? (
                  <Hub />
                ) : (
                  <>
                    {(tab !== 1 || r.worldIndex < 0) && <TopBar />}
                    {tab === 1 ? (
                      <Aether />
                    ) : r.isHome ? (
                      <Chat />
                    ) : (
                      <div className="touch-pan-y overflow-y-auto flex-1 min-h-0">
                        <div className="page" key={r.route}>
                          {r.page === "library" || r.page === "images" ? (
                            <Library />
                          ) : r.page === "raina-motion" ? (
                            <RainaMotion />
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
              </div>
            ),
          )}
        </motion.div>
        <BottomNav />
      </main>
      {r.modal &&
        (["Prompt actions", "Select text"].includes(r.modal.name) ? (
          <PromptActions />
        ) : (
          <Modals key={r.modal.name} />
        ))}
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
