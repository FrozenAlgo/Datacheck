"use client";

import { useTheme } from "@/components/theme/ThemeProvider";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex flex-col gap-4 max-w-2xl">
      <section className="pb-3 border-b border-outline-variant">
        <h2 className="font-headline text-2xl font-semibold text-on-surface">Settings</h2>
        <p className="text-[14px] text-on-surface-variant mt-1">Workspace preferences and theme.</p>
      </section>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)] flex flex-col gap-4">
        <div>
          <h3 className="text-[15px] font-semibold text-on-surface">Appearance</h3>
          <p className="text-[13px] text-on-surface-variant mt-0.5">Theme is stored in this browser only.</p>
        </div>
        <div className="flex gap-2">
          {["light", "dark"].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              className={`px-4 py-2 rounded-md text-[13px] font-medium border transition-colors ${
                theme === mode
                  ? "bg-primary-container text-on-primary-container border-primary-container"
                  : "border-outline-variant text-on-surface-variant hover:bg-surface-container"
              }`}
            >
              {mode === "light" ? "Light" : "Dark"}
            </button>
          ))}
        </div>
      </section>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
        <h3 className="text-[15px] font-semibold text-on-surface">API</h3>
        <p className="text-[13px] text-on-surface-variant mt-1">
          Backend default: <code className="font-mono text-[12px]">http://127.0.0.1:8000</code>
        </p>
        <p className="text-[13px] text-on-surface-variant mt-1">
          Override with <code className="font-mono text-[12px]">NEXT_PUBLIC_API_URL</code>.
        </p>
      </section>
    </div>
  );
}
