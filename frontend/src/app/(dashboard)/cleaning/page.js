"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  previewCleaning,
  downloadCleanedFile,
  previewSavedDataset,
  downloadCleanedSavedDataset,
  fetchCleaningHistory,
  downloadCleaningJob,
  formatError,
} from "@/lib/api";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import Badge from "@/components/ui/Badge";
import { formatNumber } from "@/lib/report-utils";

export default function CleaningPage() {
  const {
    file: workspaceFile,
    filename,
    report,
    datasetId,
    setFile,
    setCleaningResult,
    cleanSummary,
    cleanPreview,
  } = useWorkspace();

  const [localFile, setLocalFile] = useState(null);
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [missingStrategy, setMissingStrategy] = useState("none");
  const [constantValue, setConstantValue] = useState("Unknown");
  const [trimWhitespace, setTrimWhitespace] = useState(false);
  const [dropColumnsText, setDropColumnsText] = useState("");
  const [cleaning, setCleaning] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [downloadingJob, setDownloadingJob] = useState(null);

  const [error, setError] = useState("");
  const [failedAction, setFailedAction] = useState("");

  const activeFile = localFile || workspaceFile;

  // Suggest drop columns that are constant from report
  const suggestedDrops =
    report?.columns?.filter((c) => c.is_constant).map((c) => c.name) || [];

  function options() {
    const dropColumns = dropColumnsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      removeDuplicates,
      missingStrategy,
      constantValue,
      trimWhitespace,
      dropColumns,
    };
  }

  async function handlePreview() {
    if (!activeFile && !datasetId) {
      setError("Upload or analyse a dataset first.");
      return;
    }

    setCleaning(true);
    setError("");
    setFailedAction("");

    try {
      const data = activeFile
        ? await previewCleaning(activeFile, options())
        : await previewSavedDataset(datasetId, options());

      setCleaningResult(data.summary, data.preview || []);
    } catch (err) {
      setError(formatError(err));
      setFailedAction("preview");
    } finally {
      setCleaning(false);
    }
  }

  async function handleDownload() {
    if (!activeFile && !datasetId) {
      setError("Upload or analyse a dataset first.");
      return;
    }

    if (!datasetId) {
      setError("Please analyse this dataset before downloading cleaned output.");
      return;
    }

    setDownloading(true);
    setError("");
    setFailedAction("");

    try {
      const blob = activeFile
        ? await downloadCleanedFile(activeFile, options(), datasetId)
        : await downloadCleanedSavedDataset(datasetId, options());
      const historyData = await fetchCleaningHistory(datasetId);
      setHistory(historyData.history || []);

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;

      const baseName = (activeFile?.name || filename || "cleaned").replace(
        /\.(csv|xlsx)$/i,
        ""
      );

      a.download = `${baseName}_cleaned.csv`;
      a.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(formatError(err));
      setFailedAction("download");
    } finally {
      setDownloading(false);
    }
  }


  useEffect(() => {
    if (!datasetId) {
      setHistory([]);
      return;
    }

    let cancelled = false;

    async function loadHistory() {
      setHistoryLoading(true);
      setHistoryError("");

      try {
        const data = await fetchCleaningHistory(datasetId);

        if (!cancelled) {
          setHistory(data.history || []);
        }
      } catch (err) {
        if (!cancelled) {
          setHistoryError(formatError(err));
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [datasetId]);

  async function handleHistoryDownload(jobId) {
    setDownloadingJob(jobId);
    setHistoryError("");

    try {
      const blob = await downloadCleaningJob(jobId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = `datacheck_cleaned_${jobId}.csv`;
      a.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      setHistoryError(formatError(err));
    } finally {
      setDownloadingJob(null);
    }
  }


  const summary = cleanSummary;
  const preview = cleanPreview || [];

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-outline-variant">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">Data Cleaning</h2>
          <p className="text-[14px] text-on-surface-variant mt-1">
            Choose cleaning actions, preview the impact, then download a clean CSV.
          </p>
        </div>
        <Link
          href="/analysis"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-outline-variant text-[13px] font-medium text-on-surface hover:border-primary"
        >
          <span className="material-symbols-outlined text-[18px]">analytics</span>
          Back to analysis
        </Link>
      </section>

      {report && (
        <div className="p-3 rounded-md bg-secondary-container text-on-secondary-container text-[13px]">
          Working from analysis of <span className="font-mono font-medium">{filename || "dataset"}</span>
          {" · "}
          {formatNumber(report.total_rows)} rows · {formatNumber(report.duplicate_rows)} duplicates ·{" "}
          {formatNumber(report.total_missing_values)} missing
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)] flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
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
              className="block w-full text-[13px] text-on-surface file:mr-3 file:px-3 file:py-2 file:rounded-md file:border-0 file:bg-primary-container file:text-on-primary-container file:text-[13px] file:font-medium"
            />
          </label>

          {activeFile && (
            <p className="font-mono text-[12px] text-on-surface-variant">
              {activeFile.name} · {(activeFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <label className="flex items-center gap-2 text-[13px] text-on-surface">
            <input
              type="checkbox"
              checked={removeDuplicates}
              onChange={(e) => setRemoveDuplicates(e.target.checked)}
              className="rounded border-outline-variant text-primary focus:ring-primary"
            />
            Remove exact duplicate rows
          </label>

          <label className="flex items-center gap-2 text-[13px] text-on-surface">
            <input
              type="checkbox"
              checked={trimWhitespace}
              onChange={(e) => setTrimWhitespace(e.target.checked)}
              className="rounded border-outline-variant text-primary focus:ring-primary"
            />
            Trim whitespace on text columns
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-on-surface-variant">Missing value strategy</span>
            <select
              value={missingStrategy}
              onChange={(e) => setMissingStrategy(e.target.value)}
              className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="none">Do not fill</option>
              <option value="fill_mean">Fill numeric with mean</option>
              <option value="fill_median">Fill numeric with median</option>
              <option value="fill_mode">Fill with mode</option>
              <option value="fill_constant">Fill with constant</option>
            </select>
          </label>

          {missingStrategy === "fill_constant" && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-on-surface-variant">Constant value</span>
              <input
                value={constantValue}
                onChange={(e) => setConstantValue(e.target.value)}
                className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-on-surface-variant">
              Drop columns (comma-separated)
            </span>
            <input
              value={dropColumnsText}
              onChange={(e) => setDropColumnsText(e.target.value)}
              placeholder="e.g. id, notes"
              className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
            />
            {suggestedDrops.length > 0 && (
              <button
                type="button"
                className="text-left text-[12px] text-secondary hover:underline"
                onClick={() => setDropColumnsText(suggestedDrops.join(", "))}
              >
                Suggest constant columns: {suggestedDrops.join(", ")}
              </button>
            )}
          </label>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handlePreview}
              disabled={cleaning || (!activeFile && !datasetId)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
            >
              {cleaning ? "Previewing…" : "Preview cleaning"}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading || (!activeFile && !datasetId)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-outline-variant text-on-surface text-[13px] font-medium hover:border-primary disabled:opacity-50"
            >
              {downloading ? "Downloading…" : "Download cleaned CSV"}
            </button>
          </div>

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
                    Cleaning couldn't be completed
                  </p>
                  <p className="mt-1 text-[12px]">{error}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={failedAction === "download" ? handleDownload : handlePreview}
                disabled={cleaning || downloading}
                className="shrink-0 px-3 py-2 rounded-md bg-error text-white text-[12px] font-medium hover:opacity-90 disabled:opacity-50"
              >
                {cleaning || downloading ? "Retrying..." : "Try again"}
              </button>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)] flex flex-col gap-4 min-h-[320px]">
          {!summary && !error && (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 text-on-surface-variant">
              <span className="material-symbols-outlined text-[32px]">cleaning_services</span>
              <p className="text-[14px]">
                Run a preview to see before/after summary and sample rows.
              </p>
            </div>
          )}

          {summary && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                ["Rows before", summary.rows_before],
                ["Rows after", summary.rows_after],
                ["Missing resolved", summary.missing_values_resolved],
                ["Duplicates before", summary.duplicates_before],
                ["Duplicates after", summary.duplicates_after],
                ["Columns after", summary.columns_after],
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
          )}

          {summary?.cleaning_log?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {summary.cleaning_log.map((step, i) => (
                <Badge key={i} variant="secondary">
                  {step.operation}
                </Badge>
              ))}
            </div>
          )}

          {preview.length > 0 && (
            <div className="overflow-x-auto">
              <p className="text-[13px] font-medium text-on-surface mb-2">First cleaned rows</p>
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low">
                    {Object.keys(preview[0]).map((col) => (
                      <th
                        key={col}
                        className="px-3 py-2 text-[11px] font-medium text-on-surface-variant uppercase whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {preview.map((row, idx) => (
                    <tr key={idx} className="hover:bg-surface-container-low">
                      {Object.values(row).map((val, cidx) => (
                        <td
                          key={cidx}
                          className="px-3 py-2 text-on-surface-variant whitespace-nowrap"
                        >
                          {val === null || val === undefined ? "—" : String(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)] flex flex-col gap-4">
        <div>
          <h3 className="font-headline text-lg font-semibold text-on-surface">
            Cleaning History
          </h3>
          <p className="text-[13px] text-on-surface-variant mt-1">
            Review previous cleaning operations and download saved results.
          </p>
        </div>

        {!datasetId && (
          <p className="text-[13px] text-on-surface-variant">
            Analyse or open a saved dataset to view its cleaning history.
          </p>
        )}

        {historyLoading && (
          <p className="text-[13px] text-on-surface-variant">
            Loading cleaning history...
          </p>
        )}

        {historyError && (
          <p className="text-[13px] text-error">
            {historyError}
          </p>
        )}

        {!historyLoading && datasetId && history.length === 0 && !historyError && (
          <p className="text-[13px] text-on-surface-variant">
            No cleaning operations recorded yet.
          </p>
        )}

        {history.map((job) => (
          <div
            key={job.id}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg border border-outline-variant bg-surface-container-low"
          >
            <div className="flex flex-col gap-1">
              <p className="text-[13px] font-semibold text-on-surface">
                Cleaning Job #{job.id}
              </p>

              <p className="text-[12px] text-on-surface-variant">
                {job.created_at
                  ? new Date(job.created_at).toLocaleString()
                  : "Date unavailable"}
              </p>

              <p className="text-[12px] text-on-surface-variant">
                {formatNumber(job.rows_before)} rows → {formatNumber(job.rows_after)} rows
              </p>

              <div className="flex flex-wrap gap-2 mt-2">
                {Object.entries(job.operations || {}).map(([key, value]) => (
                  <Badge key={key} variant="secondary">
                    {key.replaceAll("_", " ")}: {String(value)}
                  </Badge>
                ))}
              </div>
            </div>

            {job.download_available ? (
              <button
                type="button"
                onClick={() => handleHistoryDownload(job.id)}
                disabled={downloadingJob === job.id}
                className="px-3 py-2 rounded-md border border-outline-variant text-[12px] font-medium text-on-surface hover:border-primary disabled:opacity-50"
              >
                {downloadingJob === job.id ? "Downloading..." : "Download CSV"}
              </button>
            ) : (
              <span className="text-[12px] text-on-surface-variant">
                No saved output
              </span>
            )}
          </div>
        ))}
      </section>

    </div>
  );
}
