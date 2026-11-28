"use client";

export default function RoleWelcomeCard({ title, description, badge }) {
  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm">
      <span className="inline-block text-xs font-extrabold uppercase px-3 py-1 rounded-full bg-[#E6F0EB] text-[#1B4332] mb-3">
        {badge}
      </span>
      <h2 className="text-xl font-extrabold text-[#11221A]">{title}</h2>
      <p className="text-sm font-medium text-[#526059] mt-1">{description}</p>
    </div>
  );
}