"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

// Auth router — decides where to send the user on every load.
export default function Home() {
  const { user, profile, onboarding, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!profile) {
      // Profile not yet created — stay on login/signup until sign-up flow sets it
      router.replace("/login");
      return;
    }

    if (!onboarding?.onboarding_complete) {
      router.replace(profile.role === "tracker" ? "/onboarding/tracker" : "/onboarding/partner");
      return;
    }

    router.replace(profile.role === "tracker" ? "/tracker/today" : "/partner/today");
  }, [loading, user, profile, onboarding, router]);

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-base)",
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          border: "3px solid var(--accent)",
          borderTopColor: "transparent",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
