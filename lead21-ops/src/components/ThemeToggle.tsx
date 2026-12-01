import { useEffect, useState } from "react";
import { applyTheme, readTheme, type ThemeMode } from "../lib/theme";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>(() =>
    typeof document !== "undefined" ? readTheme() : "dark",
  );

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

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
        onClick={() => setMode("dark")}
      >
        Koyu
      </button>
      <button
        type="button"
        className={`theme-btn ${mode === "light" ? "active" : ""}`}
        aria-pressed={mode === "light"}
        onClick={() => setMode("light")}
      >
        Açık
      </button>
    </div>
  );
}
