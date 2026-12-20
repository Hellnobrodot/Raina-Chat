"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { Download } from "lucide-react";
type Prompt = Event & { prompt: () => Promise<void> };
const Install = createContext<null | (() => void)>(null);
export function InstallProvider({ children }: { children: React.ReactNode }) {
  const [event, save] = useState<Prompt | null>(null),
    [installed, set] = useState(false);
  useEffect(() => {
    const ready = (e: Event) => {
      e.preventDefault();
      save(e as Prompt);
    };
    const done = () => {
      save(null);
      set(true);
    };
    if (
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone
    )
      done();
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(console.error);
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  function install() {
    const help = () =>
      alert(
        /iPhone|iPad|iPod/.test(navigator.userAgent)
          ? "In Safari, tap Share, then Add to Home Screen."
          : "Open your browser menu and choose Install app or Add to Home screen.",
      );
    if (!event) return help();
    event.prompt().catch(help);
    save(null);
  }
  return (
    <Install.Provider value={installed ? null : install}>
      {children}
    </Install.Provider>
  );
}
export function InstallButton() {
  const install = useContext(Install);
  return install ? (
    <button
      className="flex items-center px-2 gap-2 h-11 text-sm text-[var(--accent)]"
      onClick={install}
    >
      <Download size={17} />
      Install app
    </button>
  ) : null;
}
