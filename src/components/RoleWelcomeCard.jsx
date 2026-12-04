"use client";

import { useAuth } from "@/context/AuthContext";

export default function RoleWelcomeCard({ badge, title, description }) {
  const { userProfile, user } = useAuth();
  const userName = userProfile?.name || user?.email || "";
  const companyName = userProfile?.companyName || "";
  const dynamicTitle = userName ? `Welcome, ${userName}` : title;

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A] animate-fade-up">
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
