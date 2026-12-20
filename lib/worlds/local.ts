import { useState, useEffect } from "react";
export function useSaved<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("aether." + key) || "null") ?? initial
      );
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("aether." + key, JSON.stringify(value));
    } catch {
      alert("Storage full. Export your records before leaving.");
    }
  }, [key, value]);
  return [value, set] as const;
}
