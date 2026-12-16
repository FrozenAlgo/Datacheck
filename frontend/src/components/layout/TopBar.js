"use client";

import ThemeToggle from "@/components/theme/ThemeToggle";

export default function TopBar({ title = "Overview", onMenuClick }) {
  return (
    <header className="sticky top-0 z-20 h-14 px-4 lg:px-6 bg-surface-container-lowest border-b border-outline-variant flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-outline-variant text-on-surface"
          aria-label="Open navigation"
          onClick={onMenuClick}
        >
          <span className="material-symbols-outlined text-[18px]">menu</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface-container-low border border-outline-variant text-on-surface text-[13px] font-medium hover:bg-surface-container-high transition-colors"
          >
            Acme Analytics
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">unfold_more</span>
          </button>
          <span className="hidden sm:inline text-outline" aria-hidden="true">/</span>
          <h1 className="text-[15px] font-semibold text-on-surface truncate">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 w-64 rounded-md bg-surface-container-low border border-outline-variant focus-within:border-primary transition-colors">
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">search</span>
          <input
            type="search"
            aria-label="Search datasets, columns, or reports"
            placeholder="Search datasets..."
            className="w-full bg-transparent border-0 p-0 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
          />
          <kbd className="font-mono text-[11px] text-on-surface-variant px-1 rounded border border-outline-variant">⌘K</kbd>
        </div>

        <ThemeToggle />

        <button
          type="button"
          aria-label="Notifications"
          className="relative inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container-lowest text-on-surface-variant border border-outline-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
        >
          <span className="material-symbols-outlined text-[18px]">notifications</span>
          <span className="absolute top-2 right-2 inline-block w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
