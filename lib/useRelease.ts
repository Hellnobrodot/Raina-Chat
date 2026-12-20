import { useEffect, useRef } from "react";
import { useRaina } from "./store";

// Only replace an idle chat screen. Never discard a draft, temporary chat or open world.
export function useRelease() {
  const r = useRaina();
  const safe = useRef(false);
  safe.current = !!(
    r.ready &&
    r.isHome &&
    !r.dot &&
    !r.hub &&
    !r.drawer &&
    !r.modal &&
    !r.pop &&
    !r.temp &&
    !r.busy &&
    !r.editing &&
    !r.draft &&
    !r.uploads.length &&
    !r.voice &&
    !r.canvas &&
    !r.data.loggedOut
  );
  useEffect(() => {
    if (
      !process.env.NEXT_PUBLIC_RAINA_BUILD ||
      process.env.NODE_ENV !== "production"
    )
      return;
    const controller = new AbortController();
    let checking = false;
    const idle = () =>
      safe.current &&
      !document.hidden &&
      !document.querySelector(
        "dialog[open],.active-entry,[role=dialog],input:focus,textarea:focus,[contenteditable=true]:focus",
      );
    async function check() {
      if (checking || !idle()) return;
      checking = true;
      try {
        const response = await fetch("/release.json", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const { build } = await response.json();
        if (
          !idle() ||
          controller.signal.aborted ||
          typeof build !== "string" ||
          !build ||
          build === process.env.NEXT_PUBLIC_RAINA_BUILD
        )
          return;
        const key = "raina.refresh";
        if (sessionStorage.getItem(key) === build) return;
        sessionStorage.setItem(key, build);
        location.reload();
      } catch {
        // Offline sessions continue using the open screen until the next check.
      } finally {
        checking = false;
      }
    }
    const timer = window.setInterval(check, 60000);
    window.addEventListener("pageshow", check);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
}
