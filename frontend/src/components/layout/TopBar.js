"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { fetchDatasets, fetchReports, fetchDatasetReport, formatError } from "@/lib/api";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";

export default function TopBar({ title = "Overview", onMenuClick }) {
  const router = useRouter();
  const searchRef = useRef(null);
  const searchContainerRef = useRef(null);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [datasets, setDatasets] = useState([]);
  const [reports, setReports] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchLoaded, setSearchLoaded] = useState(false);
  const { setSavedDataset } = useWorkspace();

  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (event.key === "Escape") {
        setSearchOpen(false);
        searchRef.current?.blur();
      }
    }

    function handleClickOutside(event) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setSearchOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);
  async function loadSearchData() {
    if (searchLoaded || searchLoading) return;

    setSearchLoading(true);
    setSearchError("");

    try {
      const [datasetData, reportData] = await Promise.all([
        fetchDatasets(),
        fetchReports(),
      ]);

      setDatasets(Array.isArray(datasetData) ? datasetData : []);
      setReports(Array.isArray(reportData) ? reportData : []);
      setSearchLoaded(true);
    } catch (err) {
      setSearchError(formatError(err));
    } finally {
      setSearchLoading(false);
    }
  }

  function handleSearchChange(value) {
    setSearch(value);
    setSearchOpen(true);
  }

  const normalizedSearch = search.trim().toLowerCase();

  const filteredDatasets = normalizedSearch
    ? datasets.filter((item) =>
      item.filename?.toLowerCase().includes(normalizedSearch)
    )
    : [];

  const filteredReports = normalizedSearch
    ? reports.filter((item) =>
      item.filename?.toLowerCase().includes(normalizedSearch)
    )
    : [];

  async function openDataset(dataset) {
    try {
      const data = await fetchDatasetReport(dataset.id);

      setSavedDataset(dataset, data.report);

      setSearchOpen(false);
      setSearch("");
      router.push("/analysis");
    } catch (error) {
      setSearchError(formatError(error));
    }
  }

  function openReport(report) {
    setSearchOpen(false);
    setSearch("");
    router.push(`/reports?report=${report.id}`);
  }
  return (
    <header className="sticky top-0 z-20 h-14 px-4 lg:px-6 bg-surface-container-lowest border-b border-outline-variant flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-outline-variant text-on-surface"
          aria-label="Open navigation"
          onClick={onMenuClick}
        >
          <span className="material-symbols-outlined text-[18px]">menu</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface-container-low border border-outline-variant text-on-surface text-[13px] font-medium hover:bg-surface-container-high transition-colors"
          >
            Analytics
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">unfold_more</span>
          </button>
          <span className="hidden sm:inline text-outline" aria-hidden="true">/</span>
          <h1 className="text-[15px] font-semibold text-on-surface truncate">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div ref={searchContainerRef} className="relative hidden md:block">
          <div className="flex items-center gap-2 px-3 py-1.5 w-64 rounded-md bg-surface-container-low border border-outline-variant focus-within:border-primary transition-colors">
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">search</span>
            <input
              type="search"
              ref={searchRef}
              value={search}
              onFocus={() => {
                setSearchOpen(true);
                loadSearchData();
              }}
              onChange={(e) => handleSearchChange(e.target.value)}
              aria-label="Search datasets, columns, or reports"
              placeholder="Search datasets..."
              className="w-full bg-transparent border-0 p-0 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
            />
            <kbd className="font-mono text-[11px] text-on-surface-variant px-1 rounded border border-outline-variant">⌘K</kbd>
          </div>
          {searchOpen && search.trim() && (
            <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl z-50">
              {searchLoading && (
                <p className="p-4 text-sm text-on-surface-variant">
                  Searching...
                </p>
              )}

              {searchError && (
                <div className="p-4">
                  <p className="text-sm text-red-500">{searchError}</p>
                  <button
                    type="button"
                    onClick={loadSearchData}
                    className="mt-2 text-sm text-primary hover:underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              {!searchLoading && !searchError && !normalizedSearch && (
                <p className="p-4 text-sm text-on-surface-variant">
                  Start typing to search datasets and reports.
                </p>
              )}

              {!searchLoading && !searchError && normalizedSearch && (
                <>
                  {filteredDatasets.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-xs font-semibold uppercase text-on-surface-variant">
                        Datasets
                      </p>

                      {filteredDatasets.slice(0, 5).map((dataset, index) => (
                        <button
                          key={dataset.id ?? dataset.filename ?? index}
                          type="button"
                          onClick={() => openDataset(dataset)}
                          className="w-full text-left px-3 py-2 rounded-md text-sm text-on-surface hover:bg-surface-container-high transition-colors"
                        >
                          <span className="material-symbols-outlined text-sm mr-2 align-middle">
                            database
                          </span>
                          {dataset.filename}
                        </button>
                      ))}
                    </div>
                  )}

                  {filteredReports.length > 0 && (
                    <div className="p-2 border-t border-outline-variant">
                      <p className="px-2 py-1 text-xs font-semibold uppercase text-on-surface-variant">
                        Reports
                      </p>

                      {filteredReports.slice(0, 5).map((report, index) => (
                        <button
                          key={report.id ?? report.filename ?? index}
                          type="button"
                          onClick={() => openReport(report)}
                          className="w-full text-left px-3 py-2 rounded-md text-sm text-on-surface hover:bg-surface-container-high transition-colors"
                        >
                          <span className="material-symbols-outlined text-sm mr-2 align-middle">
                            description
                          </span>
                          {report.filename}
                        </button>
                      ))}
                    </div>
                  )}

                  {filteredDatasets.length === 0 && filteredReports.length === 0 && (
                    <p className="p-4 text-sm text-on-surface-variant">
                      No matching datasets or reports found.
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <ThemeToggle />

        <button
          type="button"
          aria-label="Notifications"
          className="relative inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container-lowest text-on-surface-variant border border-outline-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
        >
          <span className="material-symbols-outlined text-[18px]">notifications</span>
          <span className="absolute top-2 right-2 inline-block w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
