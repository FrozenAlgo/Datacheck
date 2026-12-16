"use client";

import Link from "next/link";
import Badge from "@/components/ui/Badge";
import QualityBar from "@/components/ui/QualityBar";
import { recentDatasets } from "@/lib/mock-data";

export default function DatasetsPage() {
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-outline-variant">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">My Datasets</h2>
          <p className="text-[14px] text-on-surface-variant mt-1">
            All files profiled in this workspace. Persistence across sessions lands in a later sprint.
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

      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[var(--shadow-sm)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                {["Dataset", "Format", "Dimensions", "Quality", "Status", "Analysed"].map((h) => (
                  <th key={h} className="px-4 py-3 text-[11px] font-medium text-on-surface-variant uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {recentDatasets.map((row) => (
                <tr key={row.id} className="hover:bg-surface-container-low">
                  <td className="px-4 py-3 text-[15px] font-semibold text-on-surface">{row.name}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">{row.format} · {row.size}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface">{row.rows.toLocaleString()} × {row.cols}</td>
                  <td className="px-4 py-3"><QualityBar score={row.quality} /></td>
                  <td className="px-4 py-3">
                    {row.status === "cleaned" ? (
                      <Badge variant="success">Cleaned</Badge>
                    ) : row.status === "critical" ? (
                      <Badge variant="error">{row.issues} issues</Badge>
                    ) : (
                      <Badge variant="warning">{row.issues} issues</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">{row.analysed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
