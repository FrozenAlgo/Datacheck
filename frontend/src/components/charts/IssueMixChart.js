"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 shadow-[var(--shadow-md)]">
      <p className="text-[12px] font-medium text-on-surface mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-[12px] text-on-surface-variant">
          <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: entry.color }} />
          {entry.name}: <span className="font-medium text-on-surface">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function IssueMixChart({ data }) {
  return (
    <div className="w-full h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: "var(--on-surface-variant)", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "var(--on-surface-variant)", fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--surface-container)" }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: "var(--on-surface-variant)" }} />
          <Bar dataKey="missing" name="Missing" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="duplicates" name="Duplicates" fill="var(--chart-3)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="outliers" name="Outliers" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
