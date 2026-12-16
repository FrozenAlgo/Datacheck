"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 shadow-[var(--shadow-md)]">
      <p className="text-[12px] font-medium text-on-surface mb-1">{label}</p>
      <p className="text-[12px] text-on-surface-variant">
        Missing: <span className="font-medium text-on-surface">{payload[0].value}%</span>
      </p>
    </div>
  );
}

export default function MissingBarChart({ data }) {
  return (
    <div className="w-full h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="column" tick={{ fill: "var(--on-surface-variant)", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-20} textAnchor="end" height={48} />
          <YAxis tick={{ fill: "var(--on-surface-variant)", fontSize: 11 }} axisLine={false} tickLine={false} width={32} unit="%" />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--surface-container)" }} />
          <Bar dataKey="missing" name="Missing %" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
