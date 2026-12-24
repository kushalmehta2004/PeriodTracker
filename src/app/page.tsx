"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Root page redirects to the tracker shell.
// In Phase 1 this will check auth and route to login or the correct role.
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/tracker");
  }, [router]);
  return null;
}
