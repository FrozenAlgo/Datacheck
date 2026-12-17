
"use client";

import {
    ResponsiveContainer,
    LineChart,
    Line,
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
            {payload.map((item) => (
                <p key={item.dataKey} className="text-[12px] text-on-surface-variant">
                    {item.name}:{" "}
                    <span className="font-medium text-on-surface">
                        {item.value}
                    </span>
                </p>
            ))}
        </div>
    );
}

function ChartCard({ title, description, children }) {
    return (
        <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)]">
            <div className="mb-3">
                <h3 className="font-headline text-lg font-semibold text-on-surface">
                    {title}
                </h3>
                <p className="text-[12px] text-on-surface-variant mt-1">
                    {description}
                </p>
            </div>
            {children}
        </section>
    );
}

function EmptyChart({ message = "No activity yet." }) {
    return (
        <div className="h-[220px] flex items-center justify-center text-[13px] text-on-surface-variant">
            {message}
        </div>
    );
}

const axisStyle = {
    fill: "var(--on-surface-variant)",
    fontSize: 11,
};

const gridStyle = {
    stroke: "var(--chart-grid)",
    strokeDasharray: "3 3",
};

export default function WorkspaceCharts({ stats }) {
    const quality = stats?.quality_trend || [];
    const issues = stats?.issues_breakdown || [];
    const cleaning = stats?.cleaning_activity || [];
    const uploads = stats?.upload_activity || [];

    return (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <ChartCard
                title="Data quality trend"
                description="Quality scores across your saved analyses."
            >
                {quality.length ? (
                    <div className="h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={quality}>
                                <CartesianGrid {...gridStyle} vertical={false} />
                                <XAxis dataKey="date" tick={axisStyle} axisLine={false} tickLine={false} />
                                <YAxis domain={[0, 100]} tick={axisStyle} axisLine={false} tickLine={false} width={32} />
                                <Tooltip content={<ChartTooltip />} />
                                <Line
                                    type="monotone"
                                    dataKey="score"
                                    name="Quality score"
                                    stroke="var(--chart-1)"
                                    strokeWidth={3}
                                    dot={{ r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                ) : <EmptyChart />}
            </ChartCard>

            <ChartCard
                title="Issues breakdown"
                description="Missing values and duplicate rows across your datasets."
            >
                {issues.some((item) => item.value > 0) ? (
                    <div className="h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={issues} margin={{ left: 4, right: 12 }}>
                                <CartesianGrid {...gridStyle} vertical={false} />
                                <XAxis dataKey="name" tick={axisStyle} axisLine={false} tickLine={false} />
                                <YAxis allowDecimals={false} tick={axisStyle} axisLine={false} tickLine={false} width={40} />
                                <Tooltip content={<ChartTooltip />} />
                                <Bar
                                    dataKey="value"
                                    name="Issues"
                                    fill="var(--chart-2)"
                                    radius={[6, 6, 0, 0]}
                                    maxBarSize={64}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                ) : <EmptyChart message="No issues detected." />}
            </ChartCard>

            <ChartCard
                title="Cleaning activity"
                description="Cleaning jobs and issues fixed over time."
            >
                {cleaning.length ? (
                    <div className="h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={cleaning}>
                                <CartesianGrid {...gridStyle} vertical={false} />
                                <XAxis dataKey="date" tick={axisStyle} axisLine={false} tickLine={false} />
                                <YAxis allowDecimals={false} tick={axisStyle} axisLine={false} tickLine={false} width={32} />
                                <Tooltip content={<ChartTooltip />} />
                                <Bar dataKey="jobs" name="Cleaning jobs" fill="var(--chart-1)" radius={[5, 5, 0, 0]} />
                                <Bar dataKey="issues_fixed" name="Issues fixed" fill="var(--chart-2)" radius={[5, 5, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                ) : <EmptyChart />}
            </ChartCard>

            <ChartCard
                title="Upload activity"
                description="Datasets uploaded to your workspace over time."
            >
                {uploads.length ? (
                    <div className="h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={uploads}>
                                <CartesianGrid {...gridStyle} vertical={false} />
                                <XAxis dataKey="date" tick={axisStyle} axisLine={false} tickLine={false} />
                                <YAxis allowDecimals={false} tick={axisStyle} axisLine={false} tickLine={false} width={32} />
                                <Tooltip content={<ChartTooltip />} />
                                <Bar
                                    dataKey="uploads"
                                    name="Uploads"
                                    fill="var(--chart-1)"
                                    radius={[6, 6, 0, 0]}
                                    maxBarSize={48}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                ) : <EmptyChart />}
            </ChartCard>
        </div>
    );
}
