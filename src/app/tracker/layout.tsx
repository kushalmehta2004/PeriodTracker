"use client";

import { TabBar } from "@/components/TabBar";
import { OfflineBanner } from "@/components/OfflineBanner";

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
      <main>{children}</main>
      <TabBar tabs={trackerTabs} />
    </div>
  );
}
