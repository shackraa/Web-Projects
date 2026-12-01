import { useEffect, useState } from "react";
import { applyTheme, readTheme, type ThemeMode } from "../lib/theme";

const THEME_EVENT = "lead21-theme-change";

function currentTheme(): ThemeMode {
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") return attr;
  return readTheme();
}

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
    typeof document !== "undefined" ? currentTheme() : "dark",
  );

  useEffect(() => {
    const sync = () => setMode(currentTheme());
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", sync);
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    sync();
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", sync);
      mo.disconnect();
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
