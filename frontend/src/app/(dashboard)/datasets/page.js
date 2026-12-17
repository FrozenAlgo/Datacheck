
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  fetchDatasets,
  fetchDatasetReport,
  deleteDataset,
  downloadOriginalDataset,
  formatError,
} from "@/lib/api";
import { formatNumber, qualityScoreFromReport } from "@/lib/report-utils";

function formatBytes(bytes) {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function Stat({ label, value }) {
  return (
    <div className="p-4 rounded-lg bg-surface-container-low">
      <p className="text-[11px] uppercase font-medium text-on-surface-variant">
        {label}
      </p>
      <p className="mt-1 text-xl font-semibold text-on-surface">
        {value}
      </p>
    </div>
  );
}

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);

  const router = useRouter();
  const { setSavedDataset } = useWorkspace();
  const [openingId, setOpeningId] = useState(null);

  const loadDatasets = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await fetchDatasets();
      setDatasets(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(formatError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDatasets();
  }, [loadDatasets]);

  async function handleViewReport(dataset) {
    setReportLoading(true);
    setReportError("");
    setSelectedReport(null);

    try {
      const data = await fetchDatasetReport(dataset.id);
      setSelectedReport({
        ...data,
        dataset,
      });
    } catch (err) {
      setReportError(formatError(err));
    } finally {
      setReportLoading(false);
    }
  }

  async function handleOpenWorkspace(dataset) {
    setOpeningId(dataset.id);
    setError("");

    try {
      const data = await fetchDatasetReport(dataset.id);

      setSavedDataset(dataset, data.report);
      router.push("/analysis");
    } catch (err) {
      setError(formatError(err));
    } finally {
      setOpeningId(null);
    }
  }

  async function handleDownload(dataset) {
    setDownloadingId(dataset.id);
    setError("");

    try {
      const blob = await downloadOriginalDataset(dataset.id);
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = dataset.filename;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleDelete(dataset) {
    const confirmed = window.confirm(
      `Delete "${dataset.filename}" and its saved analysis report? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(dataset.id);
    setError("");

    try {
      await deleteDataset(dataset.id);
      setDatasets((current) =>
        current.filter((item) => item.id !== dataset.id)
      );
    } catch (err) {
      setError(formatError(err));
    } finally {
      setDeletingId(null);
    }
  }

  const filteredDatasets = datasets.filter((dataset) =>
    dataset.filename.toLowerCase().includes(search.toLowerCase())
  );

  const report = selectedReport?.report;
  const quality = report ? qualityScoreFromReport(report) : null;

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-outline-variant">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">
            My Datasets
          </h2>
          <p className="text-[14px] text-on-surface-variant mt-1">
            Your uploaded datasets and saved analysis history.
          </p>
        </div>

        <Link
          href="/analysis"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90"
        >
          <span className="material-symbols-outlined text-[18px]">
            upload_file
          </span>
          Upload dataset
        </Link>
      </section>

      {!loadError && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Stat label="Total datasets" value={formatNumber(datasets.length)} />
          <Stat
            label="Total rows"
            value={formatNumber(
              datasets.reduce((total, item) => total + (item.row_count || 0), 0)
            )}
          />
          <Stat
            label="Total columns"
            value={formatNumber(
              datasets.reduce(
                (total, item) => total + (item.column_count || 0),
                0
              )
            )}
          />
        </section>
      )}
      <section className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-on-surface-variant">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search datasets..."
            className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-[13px] text-on-surface outline-none focus:border-primary"
          />
        </div>

        <button
          type="button"
          onClick={loadDatasets}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-outline-variant text-on-surface text-[13px] font-medium hover:bg-surface-container-low disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">
            refresh
          </span>
          Refresh
        </button>
      </section>

      {error && (
        <div className="p-3 rounded-lg bg-error-container text-on-error-container text-[13px]">
          {error}
        </div>
      )}
      {loadError && !loading && (
        <section className="p-8 rounded-xl bg-surface-container-lowest border border-outline-variant text-center">
          <span className="material-symbols-outlined text-3xl text-error">
            cloud_off
          </span>

          <h3 className="mt-3 font-headline text-lg font-semibold text-on-surface">
            Could not load your datasets
          </h3>

          <p className="mt-2 text-[13px] text-on-surface-variant">
            {loadError}
          </p>

          <button
            type="button"
            onClick={loadDatasets}
            className="mt-4 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90"
          >
            Try again
          </button>
        </section>
      )}

      {!loadError && (
        loading ? (
          <section className="p-12 rounded-xl bg-surface-container-lowest border border-outline-variant text-center">
            <span className="material-symbols-outlined text-3xl text-primary animate-spin">
              progress_activity
            </span>
            <p className="mt-3 text-[13px] text-on-surface-variant">
              Loading your datasets...
            </p>
          </section>
        ) : filteredDatasets.length === 0 ? (
          <section className="p-10 rounded-xl bg-surface-container-lowest border border-outline-variant text-center shadow-[var(--shadow-sm)]">
            <span className="material-symbols-outlined text-[32px] text-on-surface-variant">
              {datasets.length === 0 ? "folder_open" : "search_off"}
            </span>

            <h3 className="mt-3 font-headline text-lg font-semibold text-on-surface">
              {datasets.length === 0
                ? "No datasets yet"
                : "No matching datasets"}
            </h3>

            <p className="mt-1 text-[14px] text-on-surface-variant max-w-md mx-auto">
              {datasets.length === 0
                ? "Upload and analyse a CSV or Excel file. Your saved datasets will appear here."
                : "Try searching with a different filename."}
            </p>

            {datasets.length === 0 && (
              <Link
                href="/analysis"
                className="inline-flex mt-4 items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium"
              >
                Go to analysis
              </Link>
            )}
          </section>
        ) : (
          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[var(--shadow-sm)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low">
                    {[
                      "Dataset",
                      "Format",
                      "Dimensions",
                      "Size",
                      "Uploaded",
                      "Status",
                      "Actions",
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

                <tbody className="divide-y divide-outline-variant">
                  {filteredDatasets.map((dataset) => (
                    <tr
                      key={dataset.id}
                      className="hover:bg-surface-container-low"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[20px] text-secondary">
                            description
                          </span>
                          <div>
                            <p className="text-[13px] font-semibold text-on-surface">
                              {dataset.filename}
                            </p>
                            <p className="text-[11px] text-on-surface-variant">
                              ID: {dataset.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant uppercase">
                        {dataset.file_format}
                      </td>

                      <td className="px-4 py-3 font-mono text-[12px] text-on-surface">
                        {formatNumber(dataset.row_count)} ×{" "}
                        {formatNumber(dataset.column_count)}
                      </td>

                      <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                        {formatBytes(dataset.file_size_bytes)}
                      </td>

                      <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant whitespace-nowrap">
                        {formatDate(dataset.created_at)}
                      </td>

                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-primary-container text-on-primary-container text-[11px] font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          Analysed
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenWorkspace(dataset)}
                          disabled={openingId === dataset.id}
                          className="text-[12px] font-medium text-primary hover:underline mr-3 disabled:opacity-50"
                        >
                          {openingId === dataset.id ? "Opening..." : "Open"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleViewReport(dataset)}
                          className="text-[12px] font-medium text-secondary hover:underline mr-3"
                        >
                          View report
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(dataset)}
                          disabled={downloadingId === dataset.id}
                          className="text-[12px] font-medium text-primary hover:underline mr-3 disabled:opacity-50"
                        >
                          {downloadingId === dataset.id ? "Downloading..." : "Download"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(dataset)}
                          disabled={deletingId === dataset.id}
                          className="text-[12px] font-medium text-error hover:underline disabled:opacity-50"
                        >
                          {deletingId === dataset.id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-outline-variant text-[11px] text-on-surface-variant">
              Showing {filteredDatasets.length} of {datasets.length} datasets
            </div>
          </section>
        )
      )}

      {(reportLoading || reportError || selectedReport) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-xl bg-surface-container-lowest border border-outline-variant shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 p-5 border-b border-outline-variant bg-surface-container-lowest">
              <div>
                <h3 className="font-headline text-lg font-semibold text-on-surface">
                  Analysis report
                </h3>
                <p className="text-[12px] text-on-surface-variant mt-1">
                  {selectedReport?.filename || "Loading report..."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedReport(null);
                  setReportError("");
                }}
                className="p-2 rounded-lg hover:bg-surface-container-low text-on-surface-variant"
                aria-label="Close report"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-5">
              {reportLoading ? (
                <p className="py-10 text-center text-[13px] text-on-surface-variant">
                  Loading saved report...
                </p>
              ) : reportError ? (
                <p className="p-3 rounded-lg bg-error-container text-on-error-container text-[13px]">
                  {reportError}
                </p>
              ) : report ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Stat
                      label="Rows"
                      value={formatNumber(report.total_rows)}
                    />
                    <Stat
                      label="Columns"
                      value={formatNumber(report.total_columns)}
                    />
                    <Stat
                      label="Missing values"
                      value={formatNumber(report.total_missing_values)}
                    />
                    <Stat
                      label="Duplicates"
                      value={formatNumber(report.duplicate_rows)}
                    />
                  </div>

                  <div className="mt-4 p-4 rounded-lg bg-surface-container-low">
                    <p className="text-[11px] uppercase font-medium text-on-surface-variant">
                      Data quality score
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-on-surface">
                      {quality != null ? `${quality}/100` : "—"}
                    </p>
                  </div>

                  <div className="mt-5">
                    <h4 className="font-headline font-semibold text-on-surface mb-3">
                      Column profile
                    </h4>

                    <div className="overflow-x-auto rounded-lg border border-outline-variant">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-surface-container-low">
                          <tr>
                            {["Column", "Type", "Missing", "Unique"].map(
                              (heading) => (
                                <th
                                  key={heading}
                                  className="px-3 py-2 text-[10px] uppercase font-medium text-on-surface-variant"
                                >
                                  {heading}
                                </th>
                              )
                            )}
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-outline-variant">
                          {(report.columns || []).map((column) => (
                            <tr key={column.name}>
                              <td className="px-3 py-2 font-medium text-on-surface">
                                {column.name}
                              </td>
                              <td className="px-3 py-2 text-on-surface-variant">
                                {column.data_type}
                              </td>
                              <td className="px-3 py-2 font-mono text-on-surface">
                                {formatNumber(column.missing_count)}
                              </td>
                              <td className="px-3 py-2 font-mono text-on-surface">
                                {formatNumber(column.unique_values)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
