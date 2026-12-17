
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import QualityBar from "@/components/ui/QualityBar";
import MissingBarChart from "@/components/charts/MissingBarChart";
import TypeMixChart from "@/components/charts/TypeMixChart";
import WorkspaceCharts from "@/components/charts/WorkspaceCharts";
import {
  fetchDatasets,
  fetchDatasetReport,
  fetchDashboardStats,
  fetchUsage,
  formatError,
} from "@/lib/api";

import {
  formatNumber,
  missingByColumnFromReport,
  qualityScoreFromReport,
  typeMixFromReport,
} from "@/lib/report-utils";

function statusBadge(row) {
  if (row.status === "cleaned") {
    return <Badge variant="success">Clean</Badge>;
  }

  if (row.status === "critical") {
    return <Badge variant="error">{row.issues} issues</Badge>;
  }

  return <Badge variant="warning">{row.issues} issues</Badge>;
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatBytes(bytes) {
  if (bytes == null) return "—";

  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function UsageCard({ usage }) {
  if (!usage) return null;

  const usageItems = [
    {
      label: "Datasets",
      used: usage.datasets.used,
      limit: usage.datasets.limit,
      detail: `${usage.datasets.remaining} remaining`,
    },
    {
      label: "Analyses",
      used: usage.analyses.used,
      limit: usage.analyses.limit,
      detail: `${usage.analyses.remaining} remaining`,
    },
    {
      label: "Storage",
      used: usage.storage.used_bytes,
      limit: usage.storage.limit_bytes,
      detail: `${formatBytes(usage.storage.used_bytes)} of ${formatBytes(usage.storage.limit_bytes)}`,
    },
  ];

  return (
    <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
        <div>
          <h3 className="font-headline text-lg font-semibold text-on-surface">
            Plan & usage
          </h3>
          <p className="text-[13px] text-on-surface-variant mt-1">
            Your current account limits and consumption.
          </p>
        </div>

        <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold w-fit">
          {usage.plan.name} Plan
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {usageItems.map((item) => {
          const percentage = item.limit > 0
            ? Math.min((item.used / item.limit) * 100, 100)
            : 0;

          return (
            <div key={item.label}>
              <div className="flex justify-between items-center gap-2 mb-2">
                <span className="text-sm font-medium text-on-surface">
                  {item.label}
                </span>
                <span className="text-xs text-on-surface-variant">
                  {item.label === "Storage"
                    ? `${percentage.toFixed(1)}%`
                    : `${item.used} / ${item.limit}`}
                </span>
              </div>

              <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${percentage}%` }}
                />
              </div>

              <p className="text-xs text-on-surface-variant mt-2">
                {item.detail}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-4 border-t border-outline-variant">
        <div>
          <p className="text-xs text-on-surface-variant">Maximum file size</p>
          <p className="text-sm font-semibold text-on-surface mt-1">
            {formatBytes(usage.max_file_size_bytes)}
          </p>
        </div>

        <div>
          <p className="text-xs text-on-surface-variant">Next analysis reset</p>
          <p className="text-sm font-semibold text-on-surface mt-1">
            {usage.analyses.next_reset_at
              ? formatDate(usage.analyses.next_reset_at)
              : "No pending reset"}
          </p>
          <p className="text-xs text-on-surface-variant mt-1">
            Rolling {usage.analyses.period_days}-day period
          </p>
        </div>
      </div>
    </section>
  );
}

export default function OverviewPage() {
  const [stats, setStats] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [report, setReport] = useState(null);
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [savedDatasets, dashboardStats, usageData] = await Promise.all([
        fetchDatasets(),
        fetchDashboardStats(),
        fetchUsage(),
      ]);

      const userDatasets = Array.isArray(savedDatasets)
        ? savedDatasets
        : [];

      setDatasets(userDatasets);
      setStats(dashboardStats);
      setUsage(usageData);

      if (userDatasets.length === 0) {
        setSelectedDataset(null);
        setReport(null);
        return;
      }

      const latestDataset = userDatasets[0];
      const savedReport = await fetchDatasetReport(latestDataset.id);

      setSelectedDataset(latestDataset);
      setReport(savedReport.report);
    } catch (err) {
      setError(formatError(err));
      setSelectedDataset(null);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const filename = selectedDataset?.filename || "";

  const quality = qualityScoreFromReport(report);
  const missingChart = missingByColumnFromReport(report);
  const typeMix = typeMixFromReport(report);

  const issueCount =
    (report?.duplicate_rows || 0) +
    (report?.total_missing_values || 0);

  const dataset = selectedDataset && report
    ? {
      id: selectedDataset.id,
      name: selectedDataset.filename,
      format: selectedDataset.file_format?.toUpperCase() || "—",
      size: formatBytes(selectedDataset.file_size_bytes),
      rows: selectedDataset.row_count || 0,
      cols: selectedDataset.column_count || 0,
      quality,
      status:
        issueCount === 0
          ? "cleaned"
          : (report.total_missing_values || 0) >
            (report.total_rows || 1) * 0.2 ||
            (report.duplicate_rows || 0) >
            (report.total_rows || 1) * 0.1
            ? "critical"
            : "issues",
      issues: issueCount,
      analysed: formatDate(selectedDataset.created_at),
    }
    : null;

  // Loading state
  if (loading) {
    return (
      <section className="p-12 rounded-xl bg-surface-container-lowest border border-outline-variant text-center">
        <span className="material-symbols-outlined text-3xl text-primary animate-spin">
          progress_activity
        </span>

        <p className="mt-3 text-[13px] text-on-surface-variant">
          Loading your workspace and latest analysis...
        </p>
      </section>
    );
  }

  // Error state
  if (error) {
    return (
      <section className="p-8 rounded-xl bg-surface-container-lowest border border-outline-variant text-center">
        <span className="material-symbols-outlined text-3xl text-error">
          error
        </span>

        <h3 className="mt-3 font-headline text-lg font-semibold text-on-surface">
          Could not load your dashboard
        </h3>

        <p className="mt-2 text-[13px] text-on-surface-variant">
          {error}
        </p>

        <button
          type="button"
          onClick={loadOverview}
          className="mt-4 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90"
        >
          Try again
        </button>
      </section>
    );
  }

  // Empty state
  if (datasets.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <UsageCard usage={usage} />
        <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-outline-variant">
          <div className="flex flex-col gap-1 max-w-2xl">
            <h2 className="font-headline text-2xl font-semibold text-on-surface text-balance">
              Welcome to DataCheck
            </h2>

            <p className="text-[14px] text-on-surface-variant text-pretty">
              Inspect dataset health, catch anomalies early, and export clean
              CSV or Excel files without writing code.
            </p>
          </div>

          <Link
            href="/analysis"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]">
              upload_file
            </span>
            Upload dataset
          </Link>
        </section>

        <section className="p-10 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col items-center text-center gap-4 max-w-3xl mx-auto shadow-[var(--shadow-sm)]">
          <div className="w-14 h-14 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]">
              cloud_upload
            </span>
          </div>

          <div className="flex flex-col gap-2 max-w-lg">
            <h3 className="font-headline text-xl font-semibold text-on-surface">
              No datasets uploaded yet
            </h3>

            <p className="text-[14px] text-on-surface-variant text-pretty">
              Upload any CSV or Excel file to automatically profile column
              types, surface missing values, and clean duplicates without
              writing Python.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full text-left pt-2">
            {[
              [
                "Step 1",
                "Upload CSV / XLSX",
                "Drag and drop files up to your browser limit.",
                "text-primary",
              ],
              [
                "Step 2",
                "Inspect EDA",
                "View missing values, types, and duplicates.",
                "text-secondary",
              ],
              [
                "Step 3",
                "Clean & Export",
                "Preview before/after and download CSV.",
                "text-success",
              ],
            ].map(([step, title, body, tone]) => (
              <div
                key={step}
                className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1"
              >
                <span className={`font-mono text-[11px] ${tone}`}>
                  {step}
                </span>

                <p className="text-[15px] font-semibold text-on-surface">
                  {title}
                </p>

                <p className="text-[13px] text-on-surface-variant">
                  {body}
                </p>
              </div>
            ))}
          </div>

          <Link
            href="/analysis"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 mt-2"
          >
            <span className="material-symbols-outlined text-[18px]">
              upload_file
            </span>
            Upload your first dataset
          </Link>
        </section>
      </div>
    );
  }

  // A dataset without a saved report should not be presented as a successful analysis.
  if (!report || !dataset) {
    return (
      <section className="p-8 rounded-xl bg-surface-container-lowest border border-outline-variant text-center">
        <h3 className="font-headline text-lg font-semibold text-on-surface">
          Analysis report unavailable
        </h3>

        <p className="mt-2 text-[13px] text-on-surface-variant">
          Your dataset is saved, but its analysis report could not be loaded.
        </p>

        <button
          type="button"
          onClick={loadOverview}
          className="mt-4 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium"
        >
          Retry
        </button>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <UsageCard usage={usage} />
      {/* Dashboard heading */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-outline-variant">
        <div className="flex flex-col gap-1 max-w-2xl">
          <h2 className="font-headline text-2xl font-semibold text-on-surface text-balance">
            Workspace overview
          </h2>

          <p className="text-[14px] text-on-surface-variant text-pretty">
            Your latest saved analysis and data quality insights.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadOverview}
            className="px-3 py-2 rounded-md border border-outline-variant text-[13px] font-medium text-on-surface-variant hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[16px] align-middle mr-1">
              refresh
            </span>
            Refresh
          </button>

          <Link
            href="/analysis"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[18px]">
              upload_file
            </span>
            Analyse another
          </Link>
        </div>
      </section>

      {/* Workspace-wide statistics */}
      <section
        aria-label="Workspace statistics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <StatCard
          label="Total datasets"
          value={formatNumber(stats?.total_datasets ?? 0)}
          detail="Saved in workspace"
          icon="database"
        />

        <StatCard
          label="Rows analysed"
          value={formatNumber(stats?.rows_analysed ?? 0)}
          detail="Across all datasets"
          icon="table_rows"
        />

        <StatCard
          label="Issues detected"
          value={formatNumber(stats?.issues_detected ?? 0)}
          detail="Missing values & duplicates"
          icon="warning"
          detailTone="warning"
        />

        <StatCard
          label="Issues fixed"
          value={formatNumber(stats?.issues_fixed ?? 0)}
          detail="Through cleaning jobs"
          icon="task_alt"
          detailTone="success"
        />
      </section>

      {/* Workspace-wide charts */}
      <section>
        <div className="mb-3">
          <h3 className="font-headline text-lg font-semibold text-on-surface">
            Workspace activity
          </h3>
          <p className="text-[13px] text-on-surface-variant mt-1">
            Data quality and cleaning insights across your datasets.
          </p>
        </div>

        <WorkspaceCharts stats={stats} />
      </section>


      {/* Latest analysis information */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
        <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-outline-variant">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">
                analytics
              </span>

              <h3 className="font-headline text-lg font-semibold text-on-surface">
                Your last analysis
              </h3>
            </div>

            <p className="mt-1 text-[13px] text-on-surface-variant">
              Most recently uploaded and analysed dataset in your workspace.
            </p>
          </div>

          <Badge variant="success">Saved analysis</Badge>
        </div>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide font-medium text-on-surface-variant">
              Dataset
            </p>

            <p className="mt-1 text-base font-semibold text-on-surface break-all">
              {filename}
            </p>

            <p className="mt-1 text-[12px] text-on-surface-variant">
              {dataset.format} · {dataset.size} · Analysed{" "}
              {dataset.analysed}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/datasets"
              className="px-3 py-2 rounded-md border border-outline-variant text-[12px] font-medium text-on-surface hover:bg-surface-container-low"
            >
              All datasets
            </Link>

            <Link
              href="/analysis"
              className="px-3 py-2 rounded-md bg-primary-container text-on-primary-container text-[12px] font-medium"
            >
              New analysis
            </Link>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section
        aria-label="Latest analysis statistics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <StatCard
          label="Rows"
          value={formatNumber(report.total_rows)}
          icon="table_rows"
        />

        <StatCard
          label="Columns"
          value={formatNumber(report.total_columns)}
          icon="view_column"
        />

        <StatCard
          label="Issues detected"
          value={formatNumber(issueCount)}
          detail={`${formatNumber(report.duplicate_rows || 0)} duplicates`}
          icon="warning"
          detailTone="warning"
        />

        <StatCard
          label="Quality score"
          value={quality != null ? `${quality}/100` : "—"}
          detail="Calculated from missing values and duplicates"
          icon="check_circle"
          detailTone={quality >= 90 ? "success" : "warning"}
        />
      </section>

      {/* Analysis charts */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-headline text-lg font-semibold text-on-surface">
                Missing values by column
              </h3>

              <p className="text-[12px] text-on-surface-variant mt-1">
                From your latest saved analysis.
              </p>
            </div>

            <Badge variant="secondary">EDA</Badge>
          </div>

          {missingChart.length > 0 ? (
            <MissingBarChart data={missingChart} />
          ) : (
            <p className="text-[13px] text-on-surface-variant py-12 text-center">
              No missing values detected in this dataset.
            </p>
          )}
        </div>

        <div className="xl:col-span-5 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
          <div className="mb-3">
            <h3 className="font-headline text-lg font-semibold text-on-surface">
              Column type mix
            </h3>

            <p className="text-[12px] text-on-surface-variant mt-1">
              Distribution of detected column types.
            </p>
          </div>

          <TypeMixChart data={typeMix} />
        </div>
      </section>

      {/* Latest dataset table */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col shadow-[var(--shadow-sm)]">
        <div className="p-5 border-b border-outline-variant flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-headline text-lg font-semibold text-on-surface">
              Latest dataset
            </h3>

            <p className="text-[13px] text-on-surface-variant">
              Your most recent saved dataset and its analysis results.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/datasets"
              className="px-3 py-1.5 rounded-md border border-outline-variant text-[11px] font-medium text-on-surface hover:border-primary"
            >
              View all datasets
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
                {[
                  "Dataset",
                  "Format",
                  "Dimensions",
                  "Quality score",
                  "Status",
                  "Analysed",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-3 text-[11px] font-medium text-on-surface-variant uppercase whitespace-nowrap"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              <tr className="hover:bg-surface-container-low">
                <td className="px-4 py-3 text-[13px] font-semibold text-on-surface">
                  {dataset.name}
                </td>

                <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                  {dataset.format} · {dataset.size}
                </td>

                <td className="px-4 py-3 font-mono text-[11px] text-on-surface">
                  {formatNumber(dataset.rows)} × {formatNumber(dataset.cols)}
                </td>

                <td className="px-4 py-3">
                  <QualityBar score={dataset.quality} />
                </td>

                <td className="px-4 py-3">
                  {statusBadge(dataset)}
                </td>

                <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant whitespace-nowrap">
                  {dataset.analysed}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
