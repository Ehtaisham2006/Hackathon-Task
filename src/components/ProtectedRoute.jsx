"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ allowedRole, children }) {
  const { user, role, userProfile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (userProfile?.isActive === false) {
      router.replace("/login");
      return;
    }

    if (allowedRole && role !== allowedRole) {
      if (role === "admin") router.replace("/admin");
      else if (role === "hr") router.replace("/hr");
      else if (role === "employee") router.replace("/employee");
      else router.replace("/login");
    }
  }, [user, role, userProfile, loading, allowedRole, router]);

  if (loading || !user || (allowedRole && role !== allowedRole)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F1EA] text-[#11221A] gap-3">
        <div className="h-9 w-9 rounded-full border-4 border-[#DFD7CA] border-t-[#1B4332] animate-spin" />
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#1B4332]">
          Verifying workspace access...
        </p>
      </div>
    );
  }

  return children;
}
