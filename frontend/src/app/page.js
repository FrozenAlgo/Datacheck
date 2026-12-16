
"use client";

import { useState } from "react";

const API_URL = "http://127.0.0.1:8000";

export default function Home() {
  const [file, setFile] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [missingStrategy, setMissingStrategy] = useState("none");
  const [constantValue, setConstantValue] = useState("Unknown");
  const [trimWhitespace, setTrimWhitespace] = useState(false);
  const [dropColumns, setDropColumns] = useState([]);

  const [cleaning, setCleaning] = useState(false);
  const [cleanResult, setCleanResult] = useState(null);
  const [cleanError, setCleanError] = useState("");

  function buildCleaningFormData() {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("remove_duplicates", String(removeDuplicates));
    formData.append("missing_strategy", missingStrategy);
    formData.append("constant_value", constantValue);
    formData.append("trim_whitespace", String(trimWhitespace));
    formData.append("drop_columns", JSON.stringify(dropColumns));

    return formData;
  }

  async function analyzeFile() {
    if (!file) {
      setError("Please select a CSV or Excel file first.");
      return;
    }

    setLoading(true);
    setError("");
    setReport(null);
    setCleanResult(null);
    setCleanError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_URL}/analyze`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Analysis failed.");
      }

      setReport(data.report);
      setDropColumns([]);
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to DataCheck backend. Make sure FastAPI is running."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  async function previewCleaning() {
    if (!file) {
      setCleanError("Upload a dataset first.");
      return;
    }

    setCleaning(true);
    setCleanError("");
    setCleanResult(null);

    try {
      const response = await fetch(`${API_URL}/clean/preview`, {
        method: "POST",
        body: buildCleaningFormData(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Cleaning preview failed.");
      }

      setCleanResult(data);
    } catch (err) {
      setCleanError(err.message);
    } finally {
      setCleaning(false);
    }
  }

  async function downloadCleanedFile() {
    if (!file) return;

    setCleaning(true);
    setCleanError("");

    try {
      const response = await fetch(`${API_URL}/clean/download`, {
        method: "POST",
        body: buildCleaningFormData(),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Download failed.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "datacheck_cleaned.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setCleanError(err.message);
    } finally {
      setCleaning(false);
    }
  }

  function toggleDropColumn(column) {
    setDropColumns((current) =>
      current.includes(column)
        ? current.filter((item) => item !== column)
        : [...current, column]
    );

    setCleanResult(null);
  }

  const missingCount = report
    ? Object.values(report.missing_values || {}).reduce(
      (total, value) => total + value,
      0
    )
    : 0;

  const summaryCards = report
    ? [
      {
        label: "Total rows",
        value: report.total_rows,
        description: "Records detected",
        icon: "▤",
      },
      {
        label: "Total columns",
        value: report.total_columns,
        description: "Dataset features",
        icon: "▦",
      },
      {
        label: "Missing values",
        value: missingCount,
        description: `${Number(report.missing_percentage || 0).toFixed(2)}% of cells`,
        icon: "◌",
      },
      {
        label: "Duplicate rows",
        value: report.duplicate_rows,
        description: "Repeated records",
        icon: "⧉",
      },
    ]
    : [];

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-6 md:flex">
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
              D
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">DataCheck</h1>
              <p className="text-xs text-slate-400">Data quality platform</p>
            </div>
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
            Workspace
          </p>

          <nav className="space-y-2">
            <a
              href="#overview"
              className="flex items-center gap-3 rounded-xl bg-blue-50 px-4 py-3 font-semibold text-blue-700"
            >
              <span>▦</span> Overview
            </a>
            <a
              href="#upload"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-500 hover:bg-slate-50"
            >
              <span>⇧</span> Upload dataset
            </a>
            <a
              href="#analysis"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-500 hover:bg-slate-50"
            >
              <span>⌕</span> Data analysis
            </a>
            <a
              href="#cleaning"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-500 hover:bg-slate-50"
            >
              <span>⚙</span> Data cleaning
            </a>
          </nav>

          <div className="mt-auto rounded-2xl bg-slate-50 p-4">
            <p className="font-semibold">Need help?</p>
            <p className="mt-1 text-sm text-slate-500">
              Your data workspace is ready.
            </p>
          </div>
        </aside>

        {/* Main content */}
        <section className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5 md:px-10">
            <div>
              <p className="text-sm text-slate-400">Workspace / Overview</p>
              <h2 className="mt-1 text-xl font-bold">Dashboard</h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold">My Workspace</p>
                <p className="text-xs text-slate-400">Personal account</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                U
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-6xl space-y-8 p-6 md:p-10">

            {/* Welcome */}
            <div id="overview">
              <h1 className="text-3xl font-bold tracking-tight">
                Welcome to DataCheck
              </h1>
              <p className="mt-2 text-slate-500">
                Upload, analyse and clean your datasets in one place.
              </p>
            </div>

            {/* Upload */}
            <div
              id="upload"
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
            >
              <div className="mb-6">
                <h3 className="text-lg font-bold">Upload your dataset</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Select a CSV or Excel file to begin your analysis.
                </p>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center transition hover:border-blue-400 hover:bg-blue-50">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-2xl text-blue-700">
                  ↑
                </div>

                <p className="font-semibold">
                  {file ? file.name : "Choose a file to upload"}
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  CSV or XLSX files supported
                </p>

                <input
                  type="file"
                  accept=".csv,.xlsx"
                  className="hidden"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] || null);
                    setReport(null);
                    setCleanResult(null);
                    setError("");
                    setCleanError("");
                    setDropColumns([]);
                  }}
                />
              </label>

              {error && (
                <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <p className="text-xs text-slate-400">
                  Your selected file will be analysed by DataCheck.
                </p>

                <button
                  onClick={analyzeFile}
                  disabled={!file || loading}
                  className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Analysing..." : "Analyse dataset →"}
                </button>
              </div>
            </div>

            {/* Analysis */}
            {report && (
              <>
                <div id="analysis" className="space-y-5">
                  <div>
                    <h3 className="text-xl font-bold">Dataset overview</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Initial quality analysis for {file?.name}.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {summaryCards.map((card) => (
                      <div
                        key={card.label}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-slate-500">{card.label}</p>
                          <span className="text-xl text-blue-600">
                            {card.icon}
                          </span>
                        </div>

                        <p className="mt-3 text-3xl font-bold">
                          {card.value ?? 0}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {card.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Column details */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-bold">Column analysis</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Data types, missing values and unique records in each column.
                  </p>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="bg-slate-50">
                          {["Column", "Data type", "Missing", "Unique values", "Constant"].map(
                            (heading) => (
                              <th key={heading} className="border-b px-4 py-3 font-semibold">
                                {heading}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>

                      <tbody>
                        {(report.columns || []).map((column) => (
                          <tr key={column.name}>
                            <td className="border-b px-4 py-3 font-medium">
                              {column.name}
                            </td>
                            <td className="border-b px-4 py-3 text-slate-500">
                              {column.data_type}
                            </td>
                            <td className="border-b px-4 py-3">
                              {column.missing_count}
                            </td>
                            <td className="border-b px-4 py-3">
                              {column.unique_values}
                            </td>
                            <td className="border-b px-4 py-3">
                              {column.is_constant ? "Yes" : "No"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Numeric statistics */}
                {Object.keys(report.numeric_summary || {}).length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-bold">Numerical statistics</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Statistical summary of numerical columns.
                    </p>

                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="bg-slate-50">
                            {["Column", "Mean", "Median", "Min", "Max", "Outliers"].map(
                              (heading) => (
                                <th key={heading} className="border-b px-4 py-3 font-semibold">
                                  {heading}
                                </th>
                              )
                            )}
                          </tr>
                        </thead>

                        <tbody>
                          {Object.entries(report.numeric_summary).map(([name, stats]) => (
                            <tr key={name}>
                              <td className="border-b px-4 py-3 font-medium">{name}</td>
                              <td className="border-b px-4 py-3">{stats.mean ?? "—"}</td>
                              <td className="border-b px-4 py-3">{stats.median ?? "—"}</td>
                              <td className="border-b px-4 py-3">{stats.min ?? "—"}</td>
                              <td className="border-b px-4 py-3">{stats.max ?? "—"}</td>
                              <td className="border-b px-4 py-3">{stats.outlier_count}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Cleaning controls */}
                <div id="cleaning" className="space-y-5">
                  <div>
                    <h3 className="text-xl font-bold">Data cleaning</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Choose the operations DataCheck should apply to your dataset.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                    {/* Duplicate removal */}
                    <label className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold">Remove duplicate rows</p>
                        <p className="text-sm text-slate-500">
                          Remove repeated records from your dataset.
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={removeDuplicates}
                        onChange={(e) => {
                          setRemoveDuplicates(e.target.checked);
                          setCleanResult(null);
                        }}
                        className="h-5 w-5 accent-blue-600"
                      />
                    </label>

                    <div className="my-6 border-t border-slate-100" />

                    {/* Whitespace */}
                    <label className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold">Trim whitespace</p>
                        <p className="text-sm text-slate-500">
                          Remove unnecessary spaces around text values.
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={trimWhitespace}
                        onChange={(e) => {
                          setTrimWhitespace(e.target.checked);
                          setCleanResult(null);
                        }}
                        className="h-5 w-5 accent-blue-600"
                      />
                    </label>

                    <div className="my-6 border-t border-slate-100" />

                    {/* Missing values */}
                    <div>
                      <label className="font-semibold" htmlFor="missingStrategy">
                        Handle missing values
                      </label>

                      <p className="mb-3 mt-1 text-sm text-slate-500">
                        Select how missing values should be handled.
                      </p>

                      <select
                        id="missingStrategy"
                        value={missingStrategy}
                        onChange={(e) => {
                          setMissingStrategy(e.target.value);
                          setCleanResult(null);
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3"
                      >
                        <option value="none">Do nothing</option>
                        <option value="drop_rows">Drop rows with missing values</option>
                        <option value="fill_mean">Fill numeric values with mean</option>
                        <option value="fill_median">Fill numeric values with median</option>
                        <option value="fill_mode">Fill values with mode</option>
                        <option value="fill_constant">Fill missing values with a constant</option>
                      </select>

                      {missingStrategy === "fill_constant" && (
                        <div className="mt-4">
                          <label htmlFor="constantValue" className="mb-2 block text-sm font-medium">
                            Replacement value
                          </label>
                          <input
                            id="constantValue"
                            value={constantValue}
                            onChange={(e) => {
                              setConstantValue(e.target.value);
                              setCleanResult(null);
                            }}
                            className="w-full rounded-xl border border-slate-300 px-4 py-3"
                            placeholder="Enter replacement value"
                          />
                        </div>
                      )}

                      <p className="mt-2 text-xs text-slate-400">
                        Mean and median only fill numeric columns. Mode fills columns where a mode exists.
                      </p>
                    </div>

                    <div className="my-6 border-t border-slate-100" />

                    {/* Drop columns */}
                    <div>
                      <p className="font-semibold">Remove selected columns</p>
                      <p className="mb-4 mt-1 text-sm text-slate-500">
                        Choose columns you want excluded from the cleaned dataset.
                      </p>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {(report.columns || []).map((column) => (
                          <label
                            key={column.name}
                            className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:bg-slate-50"
                          >
                            <input
                              type="checkbox"
                              checked={dropColumns.includes(column.name)}
                              onChange={() => toggleDropColumn(column.name)}
                              className="h-4 w-4 accent-blue-600"
                            />
                            <span className="break-all text-sm font-medium">
                              {column.name}
                            </span>
                          </label>
                        ))}
                      </div>

                      {dropColumns.length > 0 && (
                        <p className="mt-3 text-sm text-blue-700">
                          {dropColumns.length} column(s) selected for removal.
                        </p>
                      )}
                    </div>

                    {cleanError && (
                      <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {cleanError}
                      </p>
                    )}

                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        onClick={previewCleaning}
                        disabled={cleaning}
                        className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {cleaning ? "Processing..." : "Preview cleaning"}
                      </button>

                      <button
                        onClick={downloadCleanedFile}
                        disabled={cleaning || !cleanResult}
                        className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Download cleaned CSV ↓
                      </button>
                    </div>
                  </div>
                </div>

                {/* Cleaning results */}
                {cleanResult && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-bold">Cleaning results</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Review the changes before downloading your cleaned dataset.
                    </p>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        ["Rows before", cleanResult.summary.rows_before],
                        ["Rows after", cleanResult.summary.rows_after],
                        ["Duplicates remaining", cleanResult.summary.duplicates_after],
                        ["Missing values remaining", cleanResult.summary.missing_after],
                        ["Columns before", cleanResult.summary.columns_before],
                        ["Columns after", cleanResult.summary.columns_after],
                        ["Missing values resolved", cleanResult.summary.missing_values_resolved],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-xl bg-slate-50 p-4">
                          <p className="text-sm text-slate-500">{label}</p>
                          <p className="mt-2 text-2xl font-bold">{value ?? "—"}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6">
                      <h4 className="font-semibold">Cleaning activity log</h4>

                      <div className="mt-3 space-y-3">
                        {(cleanResult.summary.cleaning_log || []).map((item, index) => (
                          <div key={index} className="rounded-xl bg-slate-50 p-4">
                            <p className="font-medium">
                              {item.operation.replaceAll("_", " ")}
                            </p>
                            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-slate-500">
                              {JSON.stringify(item, null, 2)}
                            </pre>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="mb-3 mt-7 font-semibold">First 10 cleaned rows</p>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr>
                            {Object.keys(cleanResult.preview?.[0] || {}).map((column) => (
                              <th
                                key={column}
                                className="border-b bg-slate-50 px-4 py-3 font-semibold"
                              >
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>

                        <tbody>
                          {(cleanResult.preview || []).map((row, index) => (
                            <tr key={index}>
                              {Object.values(row).map((value, cellIndex) => (
                                <td
                                  key={cellIndex}
                                  className="border-b px-4 py-3 text-slate-600"
                                >
                                  {value === null ? "—" : String(value)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            {!report && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold">Your workspace is ready</h3>
                <p className="mt-2 text-sm text-slate-500">
                  Your analysis results will appear here after you upload a dataset.
                </p>
              </div>
            )}

            <p className="pb-4 text-center text-xs text-slate-400">
              DataCheck · Data quality made simpler.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
