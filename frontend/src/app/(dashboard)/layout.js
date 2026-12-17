
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { getCurrentUser } from "@/lib/auth";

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
  const router = useRouter();

  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      try {
        const user = await getCurrentUser();

        if (!active) return;

        if (user) {
          setAuthenticated(true);
        } else {
          router.replace("/login");
        }
      } catch {
        if (active) {
          router.replace("/login");
        }
      } finally {
        if (active) setAuthChecked(true);
      }
    }

    checkAuth();

    return () => {
      active = false;
    };
  }, [router]);

  if (!authChecked || !authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-sm text-on-surface-variant">
          Checking your account...
        </p>
      </div>
    );
  }

  const title = titles[pathname] || "DataCheck";

  return <AppShell title={title}>{children}</AppShell>;
}
