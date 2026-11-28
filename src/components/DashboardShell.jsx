"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FiLogOut } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";

export default function DashboardShell({ title, roleLabel, navItems, children }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen flex bg-[#F5F1EA] text-[#14261E]">
      <aside className="w-64 bg-[#FFFDF9] border-r border-[#DFD7CA] p-5 flex flex-col justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#1B4332] bg-[#E6F0EB] px-3 py-1 rounded-full">
            {roleLabel}
          </span>
          <h2 className="text-xl font-extrabold mt-3 text-[#11221A]">HCM Lite</h2>
          <p className="text-xs font-medium text-[#526059] truncate mt-0.5">
            {user?.email}
          </p>

          <nav className="mt-6 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
                    active
                      ? "bg-[#1B4332] text-white"
                      : "text-[#2E3D35] hover:bg-[#EFEAE0]"
                  }`}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center justify-center gap-2 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF7F2] hover:bg-[#FCE8E6] hover:text-[#9B1C1C] hover:border-[#F5C2BD] py-2.5 text-sm font-bold transition cursor-pointer"
        >
          <FiLogOut size={16} />
          <span>Sign Out</span>
        </button>
      </aside>

      <main className="flex-1 p-8">
        <h1 className="text-3xl font-extrabold text-[#11221A] mb-6">{title}</h1>
        {children}
      </main>
    </div>
  );
}