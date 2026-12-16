export default function ReportsPage() {
  return (
    <div className="flex flex-col gap-4">
      <section className="pb-3 border-b border-outline-variant">
        <h2 className="font-headline text-2xl font-semibold text-on-surface">Reports</h2>
        <p className="text-[14px] text-on-surface-variant mt-1">
          Quality reports and audit history will appear here once workspace persistence is added.
        </p>
      </section>
      <section className="p-10 rounded-xl bg-surface-container-lowest border border-outline-variant text-center shadow-[var(--shadow-sm)]">
        <span className="material-symbols-outlined text-[32px] text-on-surface-variant">summarize</span>
        <h3 className="mt-3 font-headline text-lg font-semibold text-on-surface">No saved reports yet</h3>
        <p className="mt-1 text-[14px] text-on-surface-variant max-w-md mx-auto">
          After you analyse and clean datasets, exportable quality summaries will list here.
        </p>
      </section>
    </div>
  );
}
