"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function PartnerRoot() {
  const router = useRouter();
  useEffect(() => { router.replace("/partner/today"); }, [router]);
  return null;
}
