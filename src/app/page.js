"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const router = useRouter();
  const { user, role, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const routeUser = async () => {
      if (user) {
        if (role === "admin" || role === "hr" || role === "employee") {
          router.replace(`/${role}`);
          return;
        }
      }

      try {
        const configSnap = await getDoc(doc(db, "organization", "config"));
        if (!configSnap.exists() || !configSnap.data().setupCompleted) {
          router.replace("/setup");
          return;
        }
      } catch (err) {
        console.error("Setup check failed:", err);
      }

      router.replace("/login");
    };

    routeUser();
  }, [user, role, loading, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F1EA] text-[#11221A] gap-3">
      <div className="h-10 w-10 rounded-full border-4 border-[#DFD7CA] border-t-[#1B4332] animate-spin" />
      <p className="text-xs font-extrabold uppercase tracking-widest text-[#1B4332]">
        Directing to workspace...
      </p>
    </div>
  );
}
