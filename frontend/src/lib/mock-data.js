/** Demo data for Overview / charts until real workspace persistence exists. */

export const workspaceStats = {
  totalDatasets: 14,
  datasetsDelta: "+3 this week",
  totalRows: "1,482,910",
  totalCols: "218 cols",
  issuesDetected: 1248,
  issuesDetail: "386 dupes",
  datasetsCleaned: 11,
  cleanedRate: "78.6% rate",
};

export const recentDatasets = [
  {
    id: "1",
    name: "ecommerce_orders_q4.csv",
    format: "CSV",
    size: "12.4 MB",
    rows: 84210,
    cols: 18,
    quality: 76,
    status: "issues",
    issues: 243,
    analysed: "12m ago",
    action: "Inspect EDA",
  },
  {
    id: "2",
    name: "customer_churn_telecom.xlsx",
    format: "XLSX",
    size: "18.4 MB",
    rows: 128450,
    cols: 24,
    quality: 64,
    status: "critical",
    issues: 812,
    analysed: "2h ago",
    action: "Open Studio",
  },
  {
    id: "3",
    name: "saas_subscriptions_2026.csv",
    format: "CSV",
    size: "22.1 MB",
    rows: 142850,
    cols: 16,
    quality: 98,
    status: "cleaned",
    issues: 0,
    analysed: "Yesterday",
    action: "Export CSV",
  },
  {
    id: "4",
    name: "warehouse_inventory_eu.xlsx",
    format: "XLSX",
    size: "6.8 MB",
    rows: 56120,
    cols: 12,
    quality: 95,
    status: "cleaned",
    issues: 0,
    analysed: "Dec 14",
    action: "View Report",
  },
  {
    id: "5",
    name: "marketing_attribution_raw.csv",
    format: "CSV",
    size: "41.2 MB",
    rows: 310400,
    cols: 21,
    quality: 82,
    status: "issues",
    issues: 193,
    analysed: "Dec 13",
    action: "Inspect EDA",
  },
];

export const activityFeed = [
  {
    id: "a1",
    type: "profile",
    title: "Profiled ecommerce_orders_q4.csv — 243 missing values flagged",
    detail: "Automated EDA completed across 18 columns",
    time: "12m ago",
  },
  {
    id: "a2",
    type: "upload",
    title: "Uploaded customer_churn_telecom.xlsx",
    detail: "128,450 rows ingested · 386 exact duplicates detected",
    time: "2h ago",
  },
  {
    id: "a3",
    type: "clean",
    title: "Cleaned & exported saas_subscriptions_2026.csv",
    detail: "Removed 1,420 duplicate rows and trimmed whitespace",
    time: "Yesterday",
  },
];

export const aiInsights = [
  {
    file: "ecommerce_orders_q4.csv",
    tone: "warning",
    body: "Column shipping_zip is missing 11.8% of values. Consider mode imputation or filtering incomplete guest checkouts.",
  },
  {
    file: "customer_churn_telecom.xlsx",
    tone: "error",
    body: "Contains 386 exact duplicate rows and 42 extreme outliers in monthly_charges.",
  },
];

/** Moment-style dual line series for quality trends (demo). */
export const qualityTrendData = [
  { month: "Jan", quality: 72, issues: 38 },
  { month: "Feb", quality: 68, issues: 42 },
  { month: "Mar", quality: 74, issues: 35 },
  { month: "Apr", quality: 79, issues: 28 },
  { month: "May", quality: 81, issues: 26 },
  { month: "Jun", quality: 78, issues: 30 },
  { month: "Jul", quality: 84, issues: 22 },
  { month: "Aug", quality: 86, issues: 20 },
  { month: "Sep", quality: 83, issues: 24 },
  { month: "Oct", quality: 88, issues: 16 },
  { month: "Nov", quality: 90, issues: 14 },
  { month: "Dec", quality: 92, issues: 12 },
];

/** Missing values by column (demo bar chart). */
export const missingByColumn = [
  { column: "shipping_zip", missing: 11.8 },
  { column: "email", missing: 4.2 },
  { column: "phone", missing: 9.1 },
  { column: "country", missing: 1.4 },
  { column: "plan_type", missing: 0.6 },
  { column: "monthly_charges", missing: 2.3 },
  { column: "tenure", missing: 0.2 },
];

/** Issue mix for stacked / grouped bars. */
export const issueMixByDataset = [
  { name: "Orders Q4", missing: 120, duplicates: 40, outliers: 83 },
  { name: "Churn", missing: 310, duplicates: 386, outliers: 116 },
  { name: "SaaS 2026", missing: 12, duplicates: 8, outliers: 5 },
  { name: "Inventory", missing: 18, duplicates: 4, outliers: 9 },
  { name: "Attribution", missing: 95, duplicates: 55, outliers: 43 },
];
