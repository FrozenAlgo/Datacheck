"use client";

import Link from "next/link";
import Badge from "@/components/ui/Badge";
import QualityBar from "@/components/ui/QualityBar";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { datasetFromSession, formatNumber } from "@/lib/report-utils";

export default function DatasetsPage() {
  const { report, filename, fileSize, analysedAt, hasAnalysis, clearWorkspace } = useWorkspace();
  const dataset = datasetFromSession({ filename, report, fileSize, analysedAt });

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-outline-variant">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">My Datasets</h2>
          <p className="text-[14px] text-on-surface-variant mt-1">
            Current session only. Multi-file history needs backend storage (later sprint).
          </p>
        </div>
        <Link
          href="/analysis"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90"
        >
          <span className="material-symbols-outlined text-[18px]">upload_file</span>
          Upload dataset
        </Link>
      </section>

      {!hasAnalysis && (
        <section className="p-10 rounded-xl bg-surface-container-lowest border border-outline-variant text-center shadow-[var(--shadow-sm)]">
          <span className="material-symbols-outlined text-[32px] text-on-surface-variant">
            folder_open
          </span>
          <h3 className="mt-3 font-headline text-lg font-semibold text-on-surface">
            No datasets in this session
          </h3>
          <p className="mt-1 text-[14px] text-on-surface-variant max-w-md mx-auto">
            Run an analysis to see the dataset listed here.
          </p>
          <Link
            href="/analysis"
            className="inline-flex mt-4 items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium"
          >
            Go to analysis
          </Link>
        </section>
      )}

      {dataset && (
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[var(--shadow-sm)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  {["Dataset", "Format", "Dimensions", "Quality", "Status", "Analysed", ""].map(
                    (h) => (
                      <th
                        key={h || "actions"}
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
                  <td className="px-4 py-3">
                    {dataset.status === "cleaned" ? (
                      <Badge variant="success">Clean</Badge>
                    ) : dataset.status === "critical" ? (
                      <Badge variant="error">{dataset.issues} issues</Badge>
                    ) : (
                      <Badge variant="warning">{dataset.issues} issues</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                    {dataset.analysed}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link
                      href="/analysis"
                      className="text-[12px] font-medium text-secondary hover:underline mr-3"
                    >
                      EDA
                    </Link>
                    <Link
                      href="/cleaning"
                      className="text-[12px] font-medium text-secondary hover:underline mr-3"
                    >
                      Clean
                    </Link>
                    <button
                      type="button"
                      onClick={clearWorkspace}
                      className="text-[12px] font-medium text-error hover:underline"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
