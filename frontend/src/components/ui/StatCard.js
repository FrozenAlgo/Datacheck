export default function StatCard({ label, value, detail, icon, detailTone = "muted" }) {
  const toneClass =
    detailTone === "success"
      ? "text-success"
      : detailTone === "warning"
        ? "text-warning"
        : detailTone === "error"
          ? "text-error"
          : "text-on-surface-variant";

  return (
    <article className="h-full p-5 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col justify-between gap-2 shadow-[var(--shadow-sm)]">
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-medium text-on-surface-variant">{label}</h3>
        {icon && (
          <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
            {icon}
          </span>
        )}
      </header>
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-headline text-2xl font-semibold tabular-nums text-on-surface">{value}</p>
        {detail && (
          <span className={`font-mono text-[11px] tabular-nums ${toneClass}`}>{detail}</span>
        )}
      </div>
    </article>
  );
}
