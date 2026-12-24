"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function TrackerRoot() {
  const router = useRouter();
  useEffect(() => { router.replace("/tracker/today"); }, [router]);
  return null;
}
