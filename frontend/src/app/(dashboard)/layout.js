"use client";

import { usePathname } from "next/navigation";
import AppShell from "@/components/layout/AppShell";

const titles = {
  "/overview": "Overview",
  "/datasets": "My Datasets",
  "/analysis": "Data Analysis",
  "/cleaning": "Data Cleaning",
  "/reports": "Reports",
  "/settings": "Settings",
};

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const title = titles[pathname] || "DataCheck";

  return <AppShell title={title}>{children}</AppShell>;
}
