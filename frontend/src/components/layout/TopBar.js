"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { fetchDatasets, fetchReports, formatError } from "@/lib/api";

export default function TopBar({ title = "Overview", onMenuClick }) {
  const router = useRouter();
  const searchRef = useRef(null);

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [datasets, setDatasets] = useState([]);
  const [reports, setReports] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchLoaded, setSearchLoaded] = useState(false);

  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        searchRef.current?.focus();
      }

      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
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

  function openDataset(dataset) {
    setSearchOpen(false);
    setSearch("");
    router.push("/datasets");
  }

  function openReport(report) {
    setSearchOpen(false);
    setSearch("");
    router.push("/reports");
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
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 w-64 rounded-md bg-surface-container-low border border-outline-variant focus-within:border-primary transition-colors">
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
