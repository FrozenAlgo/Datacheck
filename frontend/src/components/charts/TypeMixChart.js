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
        Columns: <span className="font-medium text-on-surface">{payload[0].value}</span>
      </p>
    </div>
  );
}

export default function TypeMixChart({ data }) {
  if (!data?.length) {
    return (
      <div className="h-[200px] flex items-center justify-center text-[13px] text-on-surface-variant">
        No column type data
      </div>
    );
  }

  return (
    <div className="w-full h-[220px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: "var(--on-surface-variant)", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fill: "var(--on-surface-variant)", fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--surface-container)" }} />
          <Bar dataKey="value" name="Columns" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
