
"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  fetchReports,
  fetchDatasetReport,
  downloadReportPdf,
  formatError,
} from "@/lib/api";
import { formatNumber } from "@/lib/report-utils";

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

function QualityScore({ score }) {
  const color =
    score >= 80
      ? "bg-green-100 text-green-800"
      : score >= 50
        ? "bg-yellow-100 text-yellow-800"
        : "bg-red-100 text-red-800";

  return (
    <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${color}`}>
      {score}/100
    </span>
  );
}

export default function ReportsPage() {
  const searchParams = useSearchParams();
  const requestedReportId = searchParams.get("report");
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportToView, setReportToView] = useState(null);
  const [downloadingReportId, setDownloadingReportId] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const [failedDownloadReport, setFailedDownloadReport] = useState(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await fetchReports();
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (!requestedReportId || loading || !reports.length) return;

    const matchingReport = reports.find(
      (item) => String(item.id) === requestedReportId
    );

    if (matchingReport) {
      handleViewReport(matchingReport);
    }
  }, [requestedReportId, loading, reports]);

  async function handleViewReport(item) {
    setReportToView(item);
    setReportLoading(true);
    setReportError("");
    setSelectedReport(null);

    try {
      const data = await fetchDatasetReport(item.dataset_id);

      setSelectedReport({
        ...data,
        summary: item,
      });
    } catch (err) {
      setReportError(formatError(err));
    } finally {
      setReportLoading(false);
    }
  }

  async function handleDownloadPdf(item) {
    setDownloadError("");
    setFailedDownloadReport(null);
    setDownloadingReportId(item.id);
    setError("");

    try {
      const blob = await downloadReportPdf(item.id);
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `DataCheck_Report_${item.id}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(formatError(err));
      setFailedDownloadReport(item);
    } finally {
      setDownloadingReportId(null);
    }
  }

  const filteredReports = reports.filter((item) =>
    item.filename.toLowerCase().includes(search.toLowerCase())
  );

  const report = selectedReport?.report;

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-outline-variant">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">
            Reports
          </h2>
          <p className="text-[14px] text-on-surface-variant mt-1">
            Review your saved data-quality reports and analysis history.
          </p>
        </div>

        <button
          type="button"
          onClick={loadReports}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-outline-variant text-on-surface text-[13px] font-medium hover:bg-surface-container-low disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">
            refresh
          </span>
          Refresh
        </button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Saved reports" value={formatNumber(reports.length)} />
        <Stat
          label="Total rows analysed"
          value={formatNumber(
            reports.reduce((sum, item) => sum + (item.total_rows || 0), 0)
          )}
        />
        <Stat
          label="Average quality score"
          value={
            reports.length
              ? `${Math.round(
                reports.reduce(
                  (sum, item) => sum + (item.quality_score || 0),
                  0
                ) / reports.length
              )}/100`
              : "—"
          }
        />
      </section>

      <section className="relative">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-on-surface-variant">
          search
        </span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search reports by filename..."
          className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-[13px] text-on-surface outline-none focus:border-primary"
        />
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg bg-error-container text-on-error-container"
        >
          <div>
            <p className="text-[13px] font-semibold">
              Reports couldn't be loaded
            </p>
            <p className="mt-1 text-[12px]">{error}</p>
          </div>

          <button
            type="button"
            onClick={loadReports}
            disabled={loading}
            className="shrink-0 px-3 py-2 rounded-md bg-error text-white text-[12px] font-medium disabled:opacity-50"
          >
            {loading ? "Retrying..." : "Try again"}
          </button>
        </div>
      )}
      {downloadError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg bg-error-container text-on-error-container"
        >
          <div>
            <p className="text-[13px] font-semibold">
              PDF download couldn't be completed
            </p>
            <p className="mt-1 text-[12px]">{downloadError}</p>
          </div>

          <button
            type="button"
            onClick={() =>
              failedDownloadReport &&
              handleDownloadPdf(failedDownloadReport)
            }
            disabled={downloadingReportId !== null || !failedDownloadReport}
            className="shrink-0 px-3 py-2 rounded-md bg-error text-white text-[12px] font-medium disabled:opacity-50"
          >
            {downloadingReportId !== null ? "Retrying..." : "Try again"}
          </button>
        </div>
      )}
      {loading ? (
        <section className="p-12 rounded-xl bg-surface-container-lowest border border-outline-variant text-center">
          <span className="material-symbols-outlined text-3xl text-primary animate-spin">
            progress_activity
          </span>
          <p className="mt-3 text-[13px] text-on-surface-variant">
            Loading saved reports...
          </p>
        </section>
      ) : !error && filteredReports.length === 0 ? (
        <section className="p-10 rounded-xl bg-surface-container-lowest border border-outline-variant text-center">
          <span className="material-symbols-outlined text-[32px] text-on-surface-variant">
            {reports.length === 0 ? "summarize" : "search_off"}
          </span>
          <h3 className="mt-3 font-headline text-lg font-semibold text-on-surface">
            {reports.length === 0 ? "No saved reports yet" : "No matching reports"}
          </h3>
          <p className="mt-1 text-[14px] text-on-surface-variant max-w-md mx-auto">
            {reports.length === 0
              ? "Analyse a dataset and your saved quality report will appear here."
              : "Try searching with a different filename."}
          </p>
        </section>
      ) : (
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[var(--shadow-sm)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  {[
                    "Dataset",
                    "Date",
                    "Format",
                    "Dimensions",
                    "Missing",
                    "Duplicates",
                    "Quality",
                    "Action",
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
                {filteredReports.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3">
                      <p className="text-[13px] font-semibold text-on-surface">
                        {item.filename}
                      </p>
                      <p className="text-[11px] text-on-surface-variant">
                        Report #{item.id}
                      </p>
                    </td>

                    <td className="px-4 py-3 text-[11px] text-on-surface-variant whitespace-nowrap">
                      {formatDate(item.created_at)}
                    </td>

                    <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant uppercase">
                      {item.file_format}
                    </td>

                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface whitespace-nowrap">
                      {formatNumber(item.total_rows)} × {formatNumber(item.total_columns)}
                    </td>

                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface">
                      {formatNumber(item.total_missing_values)}
                    </td>

                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface">
                      {formatNumber(item.duplicate_rows)}
                    </td>

                    <td className="px-4 py-3">
                      <QualityScore score={item.quality_score} />
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleViewReport(item)}
                          className="text-[12px] font-medium text-secondary hover:underline whitespace-nowrap"
                        >
                          View report
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(item)}
                          disabled={downloadingReportId === item.id}
                          className="text-[12px] font-medium text-primary hover:underline whitespace-nowrap disabled:opacity-50"
                        >
                          {downloadingReportId === item.id
                            ? "Downloading..."
                            : "Download PDF"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-outline-variant text-[11px] text-on-surface-variant">
            Showing {filteredReports.length} of {reports.length} reports
          </div>
        </section>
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
                <div
                  role="alert"
                  className="p-4 rounded-lg bg-error-container text-on-error-container"
                >
                  <p className="text-[13px] font-semibold">
                    Report couldn't be loaded
                  </p>
                  <p className="mt-1 text-[12px]">{reportError}</p>

                  <button
                    type="button"
                    onClick={() => reportToView && handleViewReport(reportToView)}
                    disabled={reportLoading || !reportToView}
                    className="mt-3 px-3 py-2 rounded-md bg-error text-white text-[12px] font-medium disabled:opacity-50"
                  >
                    Try again
                  </button>
                </div>
              ) : report ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Stat label="Rows" value={formatNumber(report.total_rows)} />
                    <Stat label="Columns" value={formatNumber(report.total_columns)} />
                    <Stat label="Missing values" value={formatNumber(report.total_missing_values)} />
                    <Stat label="Duplicates" value={formatNumber(report.duplicate_rows)} />
                  </div>

                  <div className="mt-4 p-4 rounded-lg bg-surface-container-low">
                    <p className="text-[11px] uppercase font-medium text-on-surface-variant">
                      Data quality score
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-on-surface">
                      {selectedReport.summary.quality_score}/100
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
                            {["Column", "Type", "Missing", "Unique"].map((heading) => (
                              <th key={heading} className="px-3 py-2 text-[10px] uppercase font-medium text-on-surface-variant">
                                {heading}
                              </th>
                            ))}
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-outline-variant">
                          {(report.columns || []).map((column) => (
                            <tr key={column.name}>
                              <td className="px-3 py-2 font-medium text-on-surface">{column.name}</td>
                              <td className="px-3 py-2 text-on-surface-variant">{column.data_type}</td>
                              <td className="px-3 py-2 font-mono text-on-surface">{formatNumber(column.missing_count)}</td>
                              <td className="px-3 py-2 font-mono text-on-surface">{formatNumber(column.unique_values)}</td>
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
