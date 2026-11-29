"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export default function RoleWelcomeCard({ badge, title, description }) {
  const [userName, setUserName] = useState("");
  const [companyName, setCompanyName] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) return;
      try {
        const snap = await getDoc(doc(db, "users", currentUser.uid));
        if (snap.exists()) {
          const data = snap.data();
          setUserName(data.name || currentUser.email || "");
          setCompanyName(data.companyName || "");
        }
      } catch (err) {
        console.error("Failed to fetch user profile:", err);
      }
    });

    return () => unsubscribe();
  }, []);

  const dynamicTitle = userName ? `Welcome, ${userName}` : title;

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A]">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="inline-block text-xs font-extrabold uppercase px-3 py-1 rounded-full bg-[#E6F0EB] text-[#1B4332]">
          {badge}
        </span>
        {companyName && (
          <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#DFD7CA] text-[#526059]">
            {companyName}
          </span>
        )}
      </div>

      <h2 className="text-xl font-extrabold text-[#11221A]">{dynamicTitle}</h2>
      <p className="text-sm font-medium text-[#526059] mt-1">{description}</p>
    </div>
  );
}