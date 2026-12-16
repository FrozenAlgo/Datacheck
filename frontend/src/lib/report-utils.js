/** Helpers to map DataCheck /analyze report into UI-ready shapes. */

export function qualityScoreFromReport(report) {
  if (!report) return null;
  const rows = report.total_rows || 0;
  const cols = report.total_columns || 0;
  const cells = rows * cols;
  if (cells <= 0) return 100;

  const missingRatio = (report.total_missing_values || 0) / cells;
  const dupeRatio = rows > 0 ? (report.duplicate_rows || 0) / rows : 0;

  const penalty = missingRatio * 55 + dupeRatio * 35;
  return Math.max(0, Math.min(100, Math.round(100 - penalty * 100)));
}

export function missingByColumnFromReport(report, limit = 12) {
  if (!report?.columns?.length) return [];
  return [...report.columns]
    .map((col) => ({
      column: col.name,
      missing: Number(col.missing_percent || 0),
      missingCount: col.missing_count || 0,
    }))
    .filter((c) => c.missing > 0)
    .sort((a, b) => b.missing - a.missing)
    .slice(0, limit);
}

export function typeMixFromReport(report) {
  if (!report?.columns?.length) return [];
  const counts = {};
  for (const col of report.columns) {
    const raw = String(col.data_type || "unknown");
    let bucket = "other";
    if (raw.includes("int") || raw.includes("float")) bucket = "numeric";
    else if (raw.includes("bool")) bucket = "boolean";
    else if (raw.includes("datetime") || raw.includes("date")) bucket = "datetime";
    else if (raw.includes("object") || raw.includes("string") || raw.includes("str"))
      bucket = "text";
    counts[bucket] = (counts[bucket] || 0) + 1;
  }
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}

export function formatNumber(n) {
  if (n == null || Number.isNaN(n)) return "—";
  return Number(n).toLocaleString();
}

export function datasetFromSession({ filename, report, fileSize, analysedAt }) {
  if (!report) return null;
  return {
    id: "session-current",
    name: filename || "dataset",
    format: (filename || "").toLowerCase().endsWith(".xlsx") ? "XLSX" : "CSV",
    size: fileSize ? `${(fileSize / (1024 * 1024)).toFixed(1)} MB` : "—",
    rows: report.total_rows || 0,
    cols: report.total_columns || 0,
    quality: qualityScoreFromReport(report),
    status:
      (report.duplicate_rows || 0) + (report.total_missing_values || 0) === 0
        ? "cleaned"
        : (report.total_missing_values || 0) > (report.total_rows || 1) * 0.2 ||
            (report.duplicate_rows || 0) > (report.total_rows || 1) * 0.1
          ? "critical"
          : "issues",
    issues: (report.duplicate_rows || 0) + (report.total_missing_values || 0),
    analysed: analysedAt
      ? new Date(analysedAt).toLocaleString()
      : "Just now",
  };
}
