"use client";

import { useState } from "react";
import { analyzeFile, formatError } from "@/lib/api";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";

export default function AnalysisPage() {
  const [file, setFile] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAnalyze() {
    if (!file) {
      setError("Please select a CSV or Excel file first.");
      return;
    }
    setLoading(true);
    setError("");
    setReport(null);
    try {
      const data = await analyzeFile(file);
      setReport(data.report ?? data);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }

  const columns = report?.columns || report?.column_profiles || [];
  const summary = report?.summary || report;

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-outline-variant">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">Data Analysis</h2>
          <p className="text-[14px] text-on-surface-variant mt-1">
            Upload a CSV or Excel file to profile column types, missing values, and duplicates.
          </p>
        </div>
      </section>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)] flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <label className="flex-1 flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-on-surface-variant">Dataset file</span>
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setError("");
                setReport(null);
              }}
              className="block w-full text-[13px] text-on-surface file:mr-3 file:px-3 file:py-2 file:rounded-md file:border-0 file:bg-primary-container file:text-on-primary-container file:text-[13px] file:font-medium hover:file:opacity-90"
            />
          </label>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || !file}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]">analytics</span>
            {loading ? "Analysing…" : "Run analysis"}
          </button>
        </div>

        {file && (
          <p className="font-mono text-[12px] text-on-surface-variant">
            Selected: {file.name} · {(file.size / (1024 * 1024)).toFixed(2)} MB
          </p>
        )}

        {error && (
          <div className="p-3 rounded-md bg-error-container text-on-error-container text-[13px]">
            {error}
          </div>
        )}
      </section>

      {report && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Rows"
              value={(summary?.row_count ?? summary?.rows ?? "—").toLocaleString?.() ?? summary?.row_count ?? "—"}
              icon="table_rows"
            />
            <StatCard
              label="Columns"
              value={summary?.column_count ?? summary?.columns ?? columns.length ?? "—"}
              icon="view_column"
            />
            <StatCard
              label="Duplicate rows"
              value={(summary?.duplicate_rows ?? summary?.duplicates ?? 0).toLocaleString?.() ?? "0"}
              icon="content_copy"
              detailTone="warning"
            />
            <StatCard
              label="Missing values"
              value={(summary?.total_missing ?? summary?.missing_values ?? 0).toLocaleString?.() ?? "0"}
              icon="warning"
              detailTone="warning"
            />
          </section>

          {Array.isArray(columns) && columns.length > 0 && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[var(--shadow-sm)]">
              <div className="p-5 border-b border-outline-variant">
                <h3 className="font-headline text-lg font-semibold text-on-surface">Column profile</h3>
                <p className="text-[13px] text-on-surface-variant">Types, missing counts, and sample stats from the analyser.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container-low">
                      {["Column", "Type", "Missing", "Unique", "Notes"].map((h) => (
                        <th key={h} className="px-4 py-3 text-[11px] font-medium text-on-surface-variant uppercase">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {columns.map((col, i) => {
                      const name = col.name ?? col.column ?? `col_${i}`;
                      const dtype = col.dtype ?? col.type ?? "—";
                      const missing = col.missing ?? col.null_count ?? col.missing_count ?? 0;
                      const unique = col.unique ?? col.nunique ?? "—";
                      const missingPct = col.missing_pct ?? col.missing_percentage;
                      return (
                        <tr key={name} className="hover:bg-surface-container-low">
                          <td className="px-4 py-3 font-medium text-on-surface">{name}</td>
                          <td className="px-4 py-3">
                            <Badge variant="secondary">{String(dtype)}</Badge>
                          </td>
                          <td className="px-4 py-3 font-mono text-on-surface">
                            {missing}
                            {missingPct != null ? ` (${missingPct}%)` : ""}
                          </td>
                          <td className="px-4 py-3 font-mono text-on-surface-variant">{unique}</td>
                          <td className="px-4 py-3 text-on-surface-variant max-w-xs truncate">
                            {col.sample != null ? String(col.sample) : col.notes ?? "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <details className="p-4 rounded-xl bg-surface-container-low border border-outline-variant">
            <summary className="text-[13px] font-medium text-on-surface cursor-pointer">Raw report JSON</summary>
            <pre className="mt-3 overflow-x-auto text-[11px] font-mono text-on-surface-variant whitespace-pre-wrap">
              {JSON.stringify(report, null, 2)}
            </pre>
          </details>
        </>
      )}

      {!report && !loading && (
        <section className="p-10 rounded-xl bg-surface-container-lowest border border-outline-variant text-center shadow-[var(--shadow-sm)]">
          <div className="w-14 h-14 mx-auto rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center mb-4">
            <span className="material-symbols-outlined text-[28px]">cloud_upload</span>
          </div>
          <h3 className="font-headline text-xl font-semibold text-on-surface">No analysis yet</h3>
          <p className="mt-2 text-[14px] text-on-surface-variant max-w-md mx-auto">
            Upload any CSV or Excel file to automatically profile column types, surface missing values, and spot duplicates.
          </p>
        </section>
      )}
    </div>
  );
}
