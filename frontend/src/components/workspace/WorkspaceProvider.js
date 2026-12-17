
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const WorkspaceContext = createContext(null);
const META_KEY = "datacheck-workspace-meta";

export function WorkspaceProvider({ children }) {
  const [file, setFile] = useState(null);
  const [filename, setFilename] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [datasetId, setDatasetId] = useState(null);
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
          setDatasetId(parsed.datasetId || null);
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
    (nextFile, nextReport, nextDatasetId) => {
      const name = nextFile?.name || filename || "dataset";
      const size = nextFile?.size || fileSize || 0;
      const when = new Date().toISOString();

      setFile(nextFile || null);
      setFilename(name);
      setFileSize(size);
      setDatasetId(nextDatasetId);
      setReport(nextReport);
      setCleanSummary(null);
      setCleanPreview(null);
      setAnalysedAt(when);

      persistMeta({
        datasetId: nextDatasetId,
        filename: name,
        fileSize: size,
        report: nextReport,
        analysedAt: when,
        cleanSummary: null,
      });
    },
    [filename, fileSize, persistMeta]
  );

  const setSavedDataset = useCallback(
    (dataset, nextReport) => {
      const name = dataset.filename || "dataset";
      const size = dataset.file_size_bytes || 0;
      const when = dataset.created_at || new Date().toISOString();

      setFile(null);
      setFilename(name);
      setFileSize(size);
      setDatasetId(dataset.id);
      setReport(nextReport);
      setCleanSummary(null);
      setCleanPreview(null);
      setAnalysedAt(when);

      persistMeta({
        datasetId: dataset.id,
        filename: name,
        fileSize: size,
        report: nextReport,
        analysedAt: when,
        cleanSummary: null,
      });
    },
    [persistMeta]
  );

  const setCleaningResult = useCallback(
    (summary, preview) => {
      setCleanSummary(summary);
      setCleanPreview(preview);

      persistMeta({
        datasetId,
        filename,
        fileSize,
        report,
        analysedAt,
        cleanSummary: summary,
      });
    },
    [datasetId, filename, fileSize, report, analysedAt, persistMeta]
  );

  const clearWorkspace = useCallback(() => {
    setFile(null);
    setFilename("");
    setFileSize(0);
    setDatasetId(null);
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
      datasetId,
      report,
      cleanSummary,
      cleanPreview,
      analysedAt,
      hasAnalysis: Boolean(report),
      setFile,
      setAnalysisResult,
      setSavedDataset,
      setCleaningResult,
      clearWorkspace,
    }),
    [
      ready,
      file,
      filename,
      fileSize,
      datasetId,
      report,
      cleanSummary,
      cleanPreview,
      analysedAt,
      setAnalysisResult,
      setSavedDataset,
      setCleaningResult,
      clearWorkspace,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);

  if (!ctx) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }

  return ctx;
}
