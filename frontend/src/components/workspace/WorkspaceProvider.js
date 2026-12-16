"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const WorkspaceContext = createContext(null);

const META_KEY = "datacheck-workspace-meta";

export function WorkspaceProvider({ children }) {
  const [file, setFile] = useState(null);
  const [filename, setFilename] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [report, setReport] = useState(null);
  const [cleanSummary, setCleanSummary] = useState(null);
  const [cleanPreview, setCleanPreview] = useState(null);
  const [analysedAt, setAnalysedAt] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.report) {
          setReport(parsed.report);
          setFilename(parsed.filename || "");
          setFileSize(parsed.fileSize || 0);
          setAnalysedAt(parsed.analysedAt || null);
          setCleanSummary(parsed.cleanSummary || null);
        }
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const persistMeta = useCallback((next) => {
    try {
      sessionStorage.setItem(META_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const setAnalysisResult = useCallback(
    (nextFile, nextReport) => {
      const name = nextFile?.name || filename || "dataset";
      const size = nextFile?.size || fileSize || 0;
      const when = new Date().toISOString();
      setFile(nextFile || null);
      setFilename(name);
      setFileSize(size);
      setReport(nextReport);
      setCleanSummary(null);
      setCleanPreview(null);
      setAnalysedAt(when);
      persistMeta({
        filename: name,
        fileSize: size,
        report: nextReport,
        analysedAt: when,
        cleanSummary: null,
      });
    },
    [filename, fileSize, persistMeta]
  );

  const setCleaningResult = useCallback(
    (summary, preview) => {
      setCleanSummary(summary);
      setCleanPreview(preview);
      persistMeta({
        filename,
        fileSize,
        report,
        analysedAt,
        cleanSummary: summary,
      });
    },
    [filename, fileSize, report, analysedAt, persistMeta]
  );

  const clearWorkspace = useCallback(() => {
    setFile(null);
    setFilename("");
    setFileSize(0);
    setReport(null);
    setCleanSummary(null);
    setCleanPreview(null);
    setAnalysedAt(null);
    try {
      sessionStorage.removeItem(META_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({
      ready,
      file,
      filename,
      fileSize,
      report,
      cleanSummary,
      cleanPreview,
      analysedAt,
      hasAnalysis: Boolean(report),
      setFile,
      setAnalysisResult,
      setCleaningResult,
      clearWorkspace,
    }),
    [
      ready,
      file,
      filename,
      fileSize,
      report,
      cleanSummary,
      cleanPreview,
      analysedAt,
      setAnalysisResult,
      setCleaningResult,
      clearWorkspace,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }
  return ctx;
}
