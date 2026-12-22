"use client";

import { useState } from "react";
import Link from "next/link";
import {
  analyzeFile,
  reanalyzeSavedDataset,
  formatError,
} from "@/lib/api";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";
import MissingBarChart from "@/components/charts/MissingBarChart";
import TypeMixChart from "@/components/charts/TypeMixChart";
import {
  formatNumber,
  missingByColumnFromReport,
  qualityScoreFromReport,
  typeMixFromReport,
} from "@/lib/report-utils";

export default function AnalysisPage() {
  const {
    file: workspaceFile,
    filename,
    datasetId,
    report: workspaceReport,
    setFile,
    setAnalysisResult,
  } = useWorkspace();

  const [localFile, setLocalFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeFile = localFile || workspaceFile;
  const report = workspaceReport;

  async function handleAnalyze() {
    if (!activeFile) {
      setError("Please select a CSV or Excel file first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await analyzeFile(activeFile);
      const nextReport = data.report ?? data;
      setAnalysisResult(activeFile, nextReport, data.dataset_id);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }
  async function handleReanalyze() {
    if (!datasetId) return;

    setLoading(true);
    setError("");

    try {
      const data = await reanalyzeSavedDataset(datasetId);
      const nextReport = data.report ?? data;

      setAnalysisResult(null, nextReport, datasetId);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }
  const columns = report?.columns || [];
  const missingChart = missingByColumnFromReport(report);
  const typeMix = typeMixFromReport(report);
  const quality = qualityScoreFromReport(report);

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-outline-variant">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">Data Analysis</h2>
          <p className="text-[14px] text-on-surface-variant mt-1">
            Upload a CSV or Excel file to profile column types, missing values, and duplicates.
          </p>
        </div>
        {report && (
          <Link
            href="/cleaning"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary-container text-on-primary-container text-[13px] font-medium hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[18px]">cleaning_services</span>
            Continue to cleaning
          </Link>
        )}
      </section>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)] flex flex-col gap-4">

        {/* AI Analyst — Coming Soon */}
        <section className="p-5 rounded-xl border border-outline-variant bg-surface-container-lowest shadow-[var(--shadow-sm)]">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 shrink-0 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">
                  auto_awesome
                </span>
              </div>

              <div>
                <h3 className="font-headline text-lg font-semibold text-on-surface">
                  AI Analyst
                </h3>
                <p className="text-[13px] text-on-surface-variant mt-1 max-w-2xl">
                  Go beyond traditional data analysis. Get intelligent insights,
                  ask questions about your data, and receive smart cleaning
                  recommendations.
                </p>
              </div>
            </div>

            <span className="shrink-0 self-start px-3 py-1 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-semibold uppercase tracking-wide">
              Coming Soon
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
            <div className="p-3 rounded-lg bg-surface-container-low">
              <span className="material-symbols-outlined text-primary text-[20px]">
                lightbulb
              </span>
              <p className="text-[13px] font-medium text-on-surface mt-2">
                AI Dataset Insights
              </p>
              <p className="text-[12px] text-on-surface-variant mt-1">
                Automatically explain patterns and unusual findings.
              </p>
            </div>

            <div className="p-3 rounded-lg bg-surface-container-low">
              <span className="material-symbols-outlined text-primary text-[20px]">
                chat
              </span>
              <p className="text-[13px] font-medium text-on-surface mt-2">
                Ask Your Data
              </p>
              <p className="text-[12px] text-on-surface-variant mt-1">
                Ask questions about your dataset in natural language.
              </p>
            </div>

            <div className="p-3 rounded-lg bg-surface-container-low">
              <span className="material-symbols-outlined text-primary text-[20px]">
                auto_fix_high
              </span>
              <p className="text-[13px] font-medium text-on-surface mt-2">
                Smart Cleaning
              </p>
              <p className="text-[12px] text-on-surface-variant mt-1">
                Get intelligent suggestions for fixing data-quality issues.
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <label className="flex-1 flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-on-surface-variant">Dataset file</span>
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setLocalFile(f);
                setFile(f);
                setError("");
              }}
              className="block w-full text-[13px] text-on-surface file:mr-3 file:px-3 file:py-2 file:rounded-md file:border-0 file:bg-primary-container file:text-on-primary-container file:text-[13px] file:font-medium hover:file:opacity-85 hover:file:bg-primary-container/70 hover:file:transition-all hover:file:duration-300 cursor-pointer"
            />
          </label>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || !activeFile}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]">analytics</span>
            {loading ? "Analysing…" : "Run analysis"}
          </button>
          {!activeFile && datasetId && (
            <button
              type="button"
              onClick={handleReanalyze}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-outline text-primary text-[13px] font-medium hover:bg-surface-container-low disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">
                refresh
              </span>
              {loading ? "Re-analysing…" : "Re-analyze saved dataset"}
            </button>
          )}
        </div>

        {activeFile && (
          <p className="font-mono text-[12px] text-on-surface-variant">
            Selected: {activeFile.name} · {(activeFile.size / (1024 * 1024)).toFixed(2)} MB
          </p>
        )}
        {!activeFile && filename && report && (
          <p className="text-[13px] text-on-surface-variant">
            Saved dataset: <span className="font-mono">{filename}</span>.
            You can re-analyze or clean it without uploading it again.
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg bg-error-container text-on-error-container"
          >
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[22px]">
                error
              </span>

              <div>
                <p className="text-[13px] font-semibold">
                  Analysis couldn't be completed
                </p>
                <p className="mt-1 text-[12px]">
                  {error}
                </p>
              </div>
            </div>

            {(activeFile || datasetId) && (
              <button
                type="button"
                onClick={activeFile ? handleAnalyze : handleReanalyze}
                disabled={loading}
                className="shrink-0 px-3 py-2 rounded-md bg-error text-white text-[12px] font-medium hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Retrying..." : "Try again"}
              </button>
            )}
          </div>
        )}
      </section>

      {report && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <StatCard label="Rows" value={formatNumber(report.total_rows)} icon="table_rows" />
            <StatCard label="Columns" value={formatNumber(report.total_columns)} icon="view_column" />
            <StatCard
              label="Duplicate rows"
              value={formatNumber(report.duplicate_rows)}
              icon="content_copy"
              detailTone="warning"
            />
            <StatCard
              label="Missing values"
              value={formatNumber(report.total_missing_values)}
              detail={
                report.missing_percentage != null
                  ? `${Number(report.missing_percentage).toFixed(1)}%`
                  : undefined
              }
              icon="warning"
              detailTone="warning"
            />
            <StatCard
              label="Quality score"
              value={quality != null ? `${quality}/100` : "—"}
              icon="verified"
              detailTone={quality >= 90 ? "success" : quality >= 75 ? "warning" : "error"}
            />
          </section>

          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
              <h3 className="font-headline text-lg font-semibold text-on-surface mb-3">
                Missing values by column
              </h3>
              {missingChart.length > 0 ? (
                <MissingBarChart data={missingChart} />
              ) : (
                <p className="text-[13px] text-on-surface-variant py-10 text-center">
                  No missing values detected in this dataset.
                </p>
              )}
            </div>
            <div className="xl:col-span-5 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
              <h3 className="font-headline text-lg font-semibold text-on-surface mb-3">
                Column type mix
              </h3>
              <TypeMixChart data={typeMix} />
            </div>
          </section>

          {columns.length > 0 && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[var(--shadow-sm)]">
              <div className="p-5 border-b border-outline-variant">
                <h3 className="font-headline text-lg font-semibold text-on-surface">Column profile</h3>
                <p className="text-[13px] text-on-surface-variant">
                  Types, missing counts, and uniqueness from the analyser.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container-low">
                      {["Column", "Type", "Missing", "Missing %", "Unique", "Constant"].map((h) => (
                        <th key={h} className="px-4 py-3 text-[11px] font-medium text-on-surface-variant uppercase">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {columns.map((col) => (
                      <tr key={col.name} className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 font-medium text-on-surface">{col.name}</td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary">{col.data_type}</Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-on-surface">
                          {formatNumber(col.missing_count)}
                        </td>
                        <td className="px-4 py-3 font-mono text-on-surface">
                          {col.missing_percent != null
                            ? `${Number(col.missing_percent).toFixed(1)}%`
                            : "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-on-surface-variant">
                          {formatNumber(col.unique_values)}
                        </td>
                        <td className="px-4 py-3">
                          {col.is_constant ? (
                            <Badge variant="warning">Yes</Badge>
                          ) : (
                            <span className="text-on-surface-variant">No</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {report.preview?.length > 0 && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[var(--shadow-sm)]">
              <div className="p-5 border-b border-outline-variant">
                <h3 className="font-headline text-lg font-semibold text-on-surface">Data preview</h3>
                <p className="text-[13px] text-on-surface-variant">First 10 rows of the uploaded file.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container-low">
                      {Object.keys(report.preview[0]).map((col) => (
                        <th key={col} className="px-3 py-2 text-[11px] font-medium text-on-surface-variant uppercase whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {report.preview.map((row, idx) => (
                      <tr key={idx} className="hover:bg-surface-container-low">
                        {Object.values(row).map((val, cidx) => (
                          <td key={cidx} className="px-3 py-2 text-on-surface-variant whitespace-nowrap">
                            {val === null || val === undefined ? "—" : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {!report && !loading && !error && (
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
