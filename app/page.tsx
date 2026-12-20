"use client";
import { useRef, useEffect } from "react";
import {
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
    touch = useRef([0, 0]),
    direction = useRef(1);
  const offset = useMotionValue(0),
    pan = useSpring(offset, { stiffness: 520, damping: 42 }),
    reduced = useReducedMotion();
  const canSwipe = (el: HTMLElement) =>
    innerWidth < 768 &&
    !r.modal &&
    !r.pop &&
    !r.drawer &&
    !el.closest("pre,textarea,input,select,table,.tabs,dialog,.popup,aside");
  const name = r.hub ? "more" : r.dot ? "dot" : r.isHome ? "home" : r.page;
  return (
    <div
      className="fixed inset-x-0 flex overflow-hidden"
      style={{ height: "var(--vh,100dvh)", top: "var(--offset,0px)" }}
      onTouchStart={(e) => {
        touch.current = [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchMove={(e) => {
        if (
          reduced ||
          e.touches.length !== 1 ||
          !canSwipe(e.target as HTMLElement)
        )
          return;
        const [x, y] = touch.current,
          dx = e.touches[0].clientX - x,
          dy = e.touches[0].clientY - y;
        if (Math.abs(dx) > Math.abs(dy) * 1.6 && Math.abs(dx) > 8)
          offset.set(Math.min(76, Math.max(-76, dx * 0.5)));
      }}
      onTouchCancel={() => offset.set(0)}
      onTouchEnd={(e) => {
        offset.set(0);
        const [x, y] = touch.current,
          dx = e.changedTouches[0].clientX - x,
          dy = e.changedTouches[0].clientY - y;
        if (
          !canSwipe(e.target as HTMLElement) ||
          Math.abs(dy) > 50 ||
          Math.abs(dx) < 68 ||
          e.changedTouches.length !== 1
        )
          return;
        if (dx > 0 && x < 36) {
          r.setDrawer(true);
          return;
        }
        direction.current = dx < 0 ? 1 : -1;
        if (dx > 0 && index === 0) {
          if (!r.isHome) r.go();
          else r.setDrawer(true);
        } else if (!r.busy || (index === 1 && dx < 0))
          navigate(Math.max(0, Math.min(2, index + direction.current)));
      }}
    >
      <Sidebar />
      <main className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden">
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
                  {r.isHome ? (
                    <Chat />
                  ) : (
                    <div className="overflow-y-auto flex-1 min-h-0">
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
    </div>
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
