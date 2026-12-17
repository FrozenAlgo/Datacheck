
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken, getCurrentUser } from "@/lib/auth";

const primaryNav = [
  { href: "/overview", label: "Overview", icon: "dashboard" },
  { href: "/datasets", label: "My Datasets", icon: "folder_open" },
  { href: "/analysis", label: "Data Analysis", icon: "analytics" },
  { href: "/cleaning", label: "Data Cleaning", icon: "cleaning_services" },
  { href: "/reports", label: "Reports", icon: "summarize" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const currentUser = await getCurrentUser();
        if (active) setUser(currentUser);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthChecked(true);
      }
    }

    loadUser();

    return () => {
      active = false;
    };
  }, []);

  const fullName = user?.full_name || "Your Account";
  const email = user?.email || "";
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  function handleLogout() {
    clearToken();
    router.replace("/login");
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-inverse-surface/40 dark:bg-surface-dim/70 lg:hidden ${open ? "" : "hidden"}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`fixed overflow-hidden inset-y-0 left-0 z-40 w-60 shrink-0 bg-surface-container-lowest border-r border-outline-variant flex flex-col justify-between transform transition-transform duration-200 lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="flex flex-col min-h-0 flex-1 overflow-y-auto">
          <div className="h-14 px-4 flex items-center justify-between border-b border-outline-variant">
            <Link
              href="/overview"
              className="flex items-center gap-2 text-on-surface"
              onClick={onClose}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0 text-primary"
              >
                <rect
                  x="2"
                  y="2"
                  width="20"
                  height="20"
                  rx="5"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M7 13.5L10.2 16.5L17 8.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-headline text-lg font-semibold tracking-tight">
                DataCheck
              </span>
            </Link>

            <button
              type="button"
              className="lg:hidden p-1 rounded-md text-on-surface-variant hover:bg-surface-container"
              aria-label="Close navigation"
              onClick={onClose}
            >
              <span className="material-symbols-outlined text-[18px]">
                close
              </span>
            </button>
          </div>

          <nav aria-label="Primary" className="p-3 flex flex-col gap-1">
            {primaryNav.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/overview" &&
                  pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-colors ${active
                    ? "bg-primary-container text-on-primary-container"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                    }`}
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${active ? "filled" : ""
                      }`}
                  >
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-outline-variant flex flex-col gap-2 shrink-0">
          <Link
            href="/settings"
            onClick={onClose}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">
              help
            </span>
            Help & documentation
          </Link>

          {user ? (
            <>
              <div className="flex items-center gap-3 px-2 py-2 rounded-md bg-surface-container-low border border-outline-variant">
                <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center text-[13px] font-semibold shrink-0">
                  {initials || "U"}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-on-surface truncate">
                    {fullName}
                  </p>
                  <p className="font-mono text-[11px] text-on-surface-variant truncate">
                    {email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium text-error hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  logout
                </span>
                Log out
              </button>
            </>
          ) : authChecked ? (
            <div className="flex flex-col gap-2">
              <Link
                href="/login"
                onClick={onClose}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90"
              >
                <span className="material-symbols-outlined text-[18px]">
                  login
                </span>
                Log in
              </Link>

              <Link
                href="/register"
                onClick={onClose}
                className="flex items-center justify-center px-3 py-2 rounded-md border border-outline-variant text-on-surface text-[13px] font-medium hover:bg-surface-container"
              >
                Create an account
              </Link>
            </div>
          ) : null}
        </div>
      </aside>
    </>
  );
}
