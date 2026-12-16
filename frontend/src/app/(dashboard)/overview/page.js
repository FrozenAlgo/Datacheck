"use client";

import Link from "next/link";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import QualityBar from "@/components/ui/QualityBar";
import MissingBarChart from "@/components/charts/MissingBarChart";
import TypeMixChart from "@/components/charts/TypeMixChart";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  datasetFromSession,
  formatNumber,
  missingByColumnFromReport,
  qualityScoreFromReport,
  typeMixFromReport,
} from "@/lib/report-utils";

function statusBadge(row) {
  if (row.status === "cleaned") return <Badge variant="success">Clean</Badge>;
  if (row.status === "critical") return <Badge variant="error">{row.issues} issues</Badge>;
  return <Badge variant="warning">{row.issues} issues</Badge>;
}

export default function OverviewPage() {
  const { report, filename, fileSize, analysedAt, cleanSummary, hasAnalysis, clearWorkspace } =
    useWorkspace();

  const dataset = datasetFromSession({ filename, report, fileSize, analysedAt });
  const missingChart = missingByColumnFromReport(report);
  const typeMix = typeMixFromReport(report);
  const quality = qualityScoreFromReport(report);

  // Empty state — Stitch-style onboarding
  if (!hasAnalysis) {
    return (
      <div className="flex flex-col gap-4">
        <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-outline-variant">
          <div className="flex flex-col gap-1 max-w-2xl">
            <h2 className="font-headline text-2xl font-semibold text-on-surface text-balance">
              Welcome to DataCheck
            </h2>
            <p className="text-[14px] text-on-surface-variant text-pretty">
              Inspect dataset health, catch anomalies early, and export clean CSV or Excel files
              without writing code.
            </p>
          </div>
          <Link
            href="/analysis"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              upload_file
            </span>
            Upload dataset
          </Link>
        </section>

        <section className="p-10 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col items-center text-center gap-4 max-w-3xl mx-auto shadow-[var(--shadow-sm)]">
          <div className="w-14 h-14 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              cloud_upload
            </span>
          </div>
          <div className="flex flex-col gap-2 max-w-lg">
            <h3 className="font-headline text-xl font-semibold text-on-surface">
              No datasets uploaded yet
            </h3>
            <p className="text-[14px] text-on-surface-variant text-pretty">
              Upload any CSV or Excel file to automatically profile column types, surface missing
              values, and clean duplicates without writing Python.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full text-left pt-2">
            {[
              ["Step 1", "Upload CSV / XLSX", "Drag and drop files up to your browser limit.", "text-primary"],
              ["Step 2", "Inspect EDA", "View missing values, types, and duplicates.", "text-secondary"],
              ["Step 3", "Clean & Export", "Preview before/after and download CSV.", "text-success"],
            ].map(([step, title, body, tone]) => (
              <div
                key={step}
                className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1"
              >
                <span className={`font-mono text-[11px] ${tone}`}>{step}</span>
                <p className="text-[15px] font-semibold text-on-surface">{title}</p>
                <p className="text-[13px] text-on-surface-variant">{body}</p>
              </div>
            ))}
          </div>

          <Link
            href="/analysis"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 mt-2"
          >
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            Upload your first dataset
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-outline-variant">
        <div className="flex flex-col gap-1 max-w-2xl">
          <h2 className="font-headline text-2xl font-semibold text-on-surface text-balance">
            Workspace overview
          </h2>
          <p className="text-[14px] text-on-surface-variant text-pretty">
            Live stats from your current session analysis
            {filename ? (
              <>
                {" "}
                of <span className="font-mono text-on-surface">{filename}</span>
              </>
            ) : null}
            .
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clearWorkspace}
            className="px-3 py-2 rounded-md border border-outline-variant text-[13px] font-medium text-on-surface-variant hover:bg-surface-container"
          >
            Clear session
          </button>
          <Link
            href="/analysis"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            Analyse another
          </Link>
        </div>
      </section>

      <section aria-label="Workspace statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Rows" value={formatNumber(report.total_rows)} icon="table_rows" />
        <StatCard label="Columns" value={formatNumber(report.total_columns)} icon="view_column" />
        <StatCard
          label="Issues detected"
          value={formatNumber((report.duplicate_rows || 0) + (report.total_missing_values || 0))}
          detail={`${formatNumber(report.duplicate_rows)} dupes`}
          icon="warning"
          detailTone="warning"
        />
        <StatCard
          label="Quality score"
          value={quality != null ? `${quality}/100` : "—"}
          detail={
            cleanSummary
              ? `Cleaned → ${formatNumber(cleanSummary.rows_after)} rows`
              : "Not cleaned yet"
          }
          icon="check_circle"
          detailTone={quality >= 90 ? "success" : "warning"}
        />
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-headline text-lg font-semibold text-on-surface">
              Missing values by column
            </h3>
            <Badge variant="secondary">From analysis</Badge>
          </div>
          {missingChart.length > 0 ? (
            <MissingBarChart data={missingChart} />
          ) : (
            <p className="text-[13px] text-on-surface-variant py-12 text-center">
              No missing values in this dataset.
            </p>
          )}
        </div>
        <div className="xl:col-span-5 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-headline text-lg font-semibold text-on-surface">Column type mix</h3>
          </div>
          <TypeMixChart data={typeMix} />
        </div>
      </section>

      {dataset && (
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col shadow-[var(--shadow-sm)]">
          <div className="p-5 border-b border-outline-variant flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-headline text-lg font-semibold text-on-surface">Current dataset</h3>
              <p className="text-[13px] text-on-surface-variant">
                Session-only until workspace persistence is added.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/analysis"
                className="px-3 py-1.5 rounded-md border border-outline-variant text-[11px] font-medium text-on-surface hover:border-primary"
              >
                Inspect EDA
              </Link>
              <Link
                href="/cleaning"
                className="px-3 py-1.5 rounded-md bg-primary-container text-on-primary-container text-[11px] font-medium"
              >
                Open cleaning
              </Link>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  {["Dataset", "Format", "Dimensions", "Quality score", "Status", "Analysed"].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-[11px] font-medium text-on-surface-variant uppercase"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                <tr className="hover:bg-surface-container-low">
                  <td className="px-4 py-3 text-[15px] font-semibold text-on-surface">
                    {dataset.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                    {dataset.format} · {dataset.size}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface">
                    {formatNumber(dataset.rows)} × {dataset.cols}
                  </td>
                  <td className="px-4 py-3">
                    <QualityBar score={dataset.quality} />
                  </td>
                  <td className="px-4 py-3">{statusBadge(dataset)}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                    {dataset.analysed}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {cleanSummary && (
        <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
          <header className="flex items-center gap-2 mb-3">
            <span className="material-symbols-outlined text-[18px] text-success">
              cleaning_services
            </span>
            <h3 className="font-headline text-lg font-semibold text-on-surface">
              Last cleaning preview
            </h3>
          </header>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["Rows after", cleanSummary.rows_after],
              ["Missing resolved", cleanSummary.missing_values_resolved],
              ["Duplicates after", cleanSummary.duplicates_after],
              ["Columns after", cleanSummary.columns_after],
            ].map(([label, value]) => (
              <div
                key={label}
                className="p-3 rounded-md bg-surface-container-low border border-outline-variant"
              >
                <p className="text-[11px] text-on-surface-variant">{label}</p>
                <p className="font-headline text-lg font-semibold tabular-nums text-on-surface">
                  {formatNumber(value)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
