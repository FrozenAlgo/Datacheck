export default function QualityBar({ score }) {
  const tone =
    score >= 90 ? "bg-success" : score >= 75 ? "bg-warning" : "bg-error";

  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 rounded-full bg-surface-container-high overflow-hidden">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
      </div>
      <span className="font-mono text-[11px] tabular-nums text-on-surface">{score}/100</span>
    </div>
  );
}
