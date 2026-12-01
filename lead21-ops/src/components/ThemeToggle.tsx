import { useEffect, useState } from "react";
import { applyTheme, readTheme, type ThemeMode } from "../lib/theme";

const THEME_EVENT = "lead21-theme-change";

function broadcast(mode: ThemeMode) {
  applyTheme(mode);
  try {
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: mode }));
  } catch {
    /* ignore */
  }
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>(() =>
    typeof document !== "undefined" ? readTheme() : "dark",
  );

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  useEffect(() => {
    const sync = () => setMode(readTheme());
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <div
      className={`theme-toggle ${compact ? "compact" : ""}`}
      role="group"
      aria-label="Tema"
      data-tour="theme"
    >
      <button
        type="button"
        className={`theme-btn ${mode === "dark" ? "active" : ""}`}
        aria-pressed={mode === "dark"}
        onClick={() => {
          setMode("dark");
          broadcast("dark");
        }}
      >
        Koyu
      </button>
      <button
        type="button"
        className={`theme-btn ${mode === "light" ? "active" : ""}`}
        aria-pressed={mode === "light"}
        onClick={() => {
          setMode("light");
          broadcast("light");
        }}
      >
        Açık
      </button>
    </div>
  );
}
