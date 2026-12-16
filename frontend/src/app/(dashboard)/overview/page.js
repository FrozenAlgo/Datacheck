"use client";

import Link from "next/link";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import QualityBar from "@/components/ui/QualityBar";
import QualityTrendChart from "@/components/charts/QualityTrendChart";
import MissingBarChart from "@/components/charts/MissingBarChart";
import IssueMixChart from "@/components/charts/IssueMixChart";
import {
  workspaceStats,
  recentDatasets,
  activityFeed,
  aiInsights,
  qualityTrendData,
  missingByColumn,
  issueMixByDataset,
} from "@/lib/mock-data";

function statusBadge(row) {
  if (row.status === "cleaned") return <Badge variant="success">Cleaned</Badge>;
  if (row.status === "critical") return <Badge variant="error">{row.issues} issues</Badge>;
  return <Badge variant="warning">{row.issues} issues</Badge>;
}

function activityIcon(type) {
  if (type === "upload") return { icon: "upload_file", cls: "bg-secondary-container text-on-secondary-container" };
  if (type === "clean") return { icon: "cleaning_services", cls: "bg-success-container text-on-success-container" };
  return { icon: "analytics", cls: "bg-warning-container text-on-warning-container" };
}

export default function OverviewPage() {
  return (
    <div className="flex flex-col gap-4">
      {/* Welcome + CTA */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-outline-variant">
        <div className="flex flex-col gap-1 max-w-2xl">
          <h2 className="font-headline text-2xl font-semibold text-on-surface text-balance">
            Welcome back, Arham
          </h2>
          <p className="text-[14px] text-on-surface-variant text-pretty">
            Inspect dataset health, catch anomalies early, and export clean CSV or Excel files without writing code.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/analysis"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">upload_file</span>
            Upload dataset
          </Link>
        </div>
      </section>

      {/* KPI cards */}
      <section aria-label="Workspace statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total datasets" value={workspaceStats.totalDatasets} detail={workspaceStats.datasetsDelta} icon="database" detailTone="success" />
        <StatCard label="Total rows analysed" value={workspaceStats.totalRows} detail={workspaceStats.totalCols} icon="table_rows" />
        <StatCard label="Issues detected" value={workspaceStats.issuesDetected.toLocaleString()} detail={workspaceStats.issuesDetail} icon="warning" detailTone="warning" />
        <StatCard label="Datasets cleaned" value={workspaceStats.datasetsCleaned} detail={workspaceStats.cleanedRate} icon="check_circle" detailTone="success" />
      </section>

      {/* Charts row — Moment style */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-headline text-lg font-semibold text-on-surface">Quality score trends</h3>
            <Badge variant="secondary">Workspace</Badge>
          </div>
          <QualityTrendChart data={qualityTrendData} />
        </div>
        <div className="xl:col-span-5 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-headline text-lg font-semibold text-on-surface">Missing values by column</h3>
          </div>
          <MissingBarChart data={missingByColumn} />
        </div>
      </section>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-headline text-lg font-semibold text-on-surface">Issue mix by dataset</h3>
        </div>
        <IssueMixChart data={issueMixByDataset} />
      </section>

      {/* Recent datasets table */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col shadow-[var(--shadow-sm)]">
        <div className="p-5 border-b border-outline-variant flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-headline text-lg font-semibold text-on-surface">Recent datasets</h3>
            <p className="text-[13px] text-on-surface-variant">Latest CSV and Excel files profiled in this workspace.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="px-3 py-1.5 rounded-md bg-primary-container text-on-primary-container text-[11px] font-medium">All (5)</button>
            <button type="button" className="px-3 py-1.5 rounded-md text-on-surface-variant hover:bg-surface-container text-[11px] font-medium">Needs review (3)</button>
            <button type="button" className="px-3 py-1.5 rounded-md text-on-surface-variant hover:bg-surface-container text-[11px] font-medium">Cleaned (2)</button>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                {["Dataset", "Format", "Dimensions", "Quality score", "Status", "Analysed", "Action"].map((h) => (
                  <th key={h} scope="col" className={`px-4 py-3 text-[11px] font-medium text-on-surface-variant uppercase ${h === "Action" ? "text-right" : ""}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {recentDatasets.map((row) => (
                <tr key={row.id} className="hover:bg-surface-container-low transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`material-symbols-outlined text-[18px] ${row.format === "CSV" ? "text-primary" : "text-secondary"}`}>
                        {row.format === "CSV" ? "description" : "table_chart"}
                      </span>
                      <span className="text-[15px] font-semibold text-on-surface whitespace-nowrap">{row.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">{row.format} · {row.size}</td>
                  <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-on-surface">
                    {row.rows.toLocaleString()} × {row.cols}
                  </td>
                  <td className="px-4 py-3">
                    <QualityBar score={row.quality} />
                  </td>
                  <td className="px-4 py-3">{statusBadge(row)}</td>
                  <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-on-surface-variant">{row.analysed}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={row.status === "cleaned" ? "/reports" : "/analysis"}
                      className="inline-block px-3 py-1 rounded-md border border-outline-variant text-on-surface text-[11px] font-medium whitespace-nowrap hover:border-primary transition-colors"
                    >
                      {row.action}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Activity + AI digest */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-7 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4 shadow-[var(--shadow-sm)]">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-lg font-semibold text-on-surface">Dataset activity</h3>
            <Link href="/reports" className="text-[11px] font-medium text-secondary hover:underline">View audit log</Link>
          </header>
          <ul className="flex flex-col gap-3">
            {activityFeed.map((item, idx) => {
              const meta = activityIcon(item.type);
              return (
                <li
                  key={item.id}
                  className={`flex items-start justify-between gap-3 ${idx < activityFeed.length - 1 ? "pb-3 border-b border-outline-variant" : ""}`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 p-1.5 rounded-md ${meta.cls}`}>
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{meta.icon}</span>
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <p className="text-[14px] text-on-surface">{item.title}</p>
                      <p className="text-[13px] text-on-surface-variant">{item.detail}</p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-on-surface-variant shrink-0">{item.time}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="lg:col-span-5 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col justify-between gap-3 shadow-[var(--shadow-sm)]">
          <div className="flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">auto_awesome</span>
                <h3 className="font-headline text-lg font-semibold text-on-surface">AI Quality Digest</h3>
              </div>
              <Badge variant="secondary">Contextual</Badge>
            </header>
            <p className="text-[13px] text-on-surface-variant text-pretty">
              Two active datasets require attention before downstream BI reporting:
            </p>
            <div className="flex flex-col gap-2">
              {aiInsights.map((insight) => (
                <div key={insight.file} className="p-3 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1">
                  <span className={`font-mono text-[11px] ${insight.tone === "error" ? "text-error" : "text-warning"}`}>
                    {insight.file}
                  </span>
                  <p className="text-[13px] text-on-surface">{insight.body}</p>
                </div>
              ))}
            </div>
          </div>
          <footer className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
            <span className="font-mono text-[11px] text-on-surface-variant">Review before applying</span>
            <Link
              href="/analysis"
              className="px-3 py-1.5 rounded-md bg-primary-container text-on-primary-container text-[13px] font-medium hover:opacity-90 transition-opacity"
            >
              Open in Studio
            </Link>
          </footer>
        </aside>
      </div>
    </div>
  );
}
