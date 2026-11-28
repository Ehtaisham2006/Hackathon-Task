"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const router = useRouter();
  const { user, userProfile, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    const role = userProfile?.role;
    if (role === "admin" || role === "hr" || role === "employee") {
      router.replace(`/${role}`);
    } else {
      router.replace("/login");
    }
  }, [user, userProfile, loading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F1EA] text-[#11221A]">
      <p className="text-sm font-bold">Redirecting...</p>
    </div>
  );
}