"use client";

import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch color theme"
      className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant transition-colors hover:bg-surface-container-high"
    >
      <span className="material-symbols-outlined text-[18px]">
        {isDark ? "light_mode" : "dark_mode"}
      </span>
      <span className="hidden sm:inline text-[11px] font-medium tracking-wide">
        {isDark ? "Light" : "Dark"}
      </span>
    </button>
  );
}
