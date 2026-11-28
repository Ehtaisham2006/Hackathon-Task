"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ allowedRole, children }) {
  const { user, role, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (allowedRole && role !== allowedRole) {
      if (role === "admin") router.replace("/dashboard/admin");
      else if (role === "hr") router.replace("/dashboard/hr");
      else if (role === "employee") router.replace("/dashboard/employee");
      else router.replace("/login");
    }
  }, [user, role, loading, allowedRole, router]);

  if (loading || !user || (allowedRole && role !== allowedRole)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F1EA] text-[#14261E]">
        <p className="text-sm font-bold tracking-wide text-[#1B4332]">
          Verifying workspace access...
        </p>
      </div>
    );
  }

  return children;
}