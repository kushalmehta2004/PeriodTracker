"use client";

import { TabBar } from "@/components/TabBar";
import { OfflineBanner } from "@/components/OfflineBanner";
import Link from "next/link";

const trackerTabs = [
  {
    href: "/tracker/today",
    label: "Today",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        <circle cx="10" cy="10" r="8" fillOpacity="0.2" />
        <circle cx="10" cy="10" r="4" />
      </svg>
    ),
  },
  {
    href: "/tracker/calendar",
    label: "Calendar",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <rect x="3" y="4" width="14" height="13" rx="2" />
        <path d="M3 8h14M7 2v4M13 2v4" />
      </svg>
    ),
  },
  {
    href: "/tracker/log",
    label: "Log",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        <circle cx="10" cy="10" r="8" fillOpacity="0.15" />
        <path d="M10 6v4l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <circle cx="10" cy="10" r="1.5" />
      </svg>
    ),
  },
  {
    href: "/tracker/insights",
    label: "Insights",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d="M4 14l4-4 3 3 5-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    href: "/tracker/us",
    label: "Us",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        <circle cx="7" cy="8" r="3" fillOpacity="0.7" />
        <circle cx="13" cy="8" r="3" fillOpacity="0.7" />
        <path d="M2 17c0-3 2-4 5-4h6c3 0 5 1 5 4" fillOpacity="0.3" />
      </svg>
    ),
  },
];

export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100dvh", paddingBottom: "var(--tab-bar-height)" }}>
      <OfflineBanner />
      {/* Settings gear — fixed top-right */}
      <Link
        href="/settings"
        aria-label="Settings"
        style={{
          position: "fixed",
          top: 12,
          right: 16,
          zIndex: 50,
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          borderRadius: "50%",
          width: 36,
          height: 36,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textDecoration: "none",
          color: "var(--text-secondary)",
        }}
      >
        <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
          <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
        </svg>
      </Link>
      <main>{children}</main>
      <TabBar tabs={trackerTabs} />
    </div>
  );
}
