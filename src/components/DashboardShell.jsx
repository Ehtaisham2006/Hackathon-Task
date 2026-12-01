"use client";

import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { FiLogOut } from "react-icons/fi";
import { auth } from "@/lib/firebase";

export default function DashboardShell({
  portalTitle,
  userName = "User",
  activeTab,
  onSelectTab,
  navItems = [],
  children,
}) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } finally {
      router.push("/login");
    }
  };

  const currentLabel =
    navItems.find((item) => item.key === activeTab)?.label || "Dashboard";

  return (
    <div className="min-h-screen w-full bg-[#F5F1EA] text-[#11221A] flex">
      {/* Full-height Sticky Sidebar */}
      <aside className="hidden md:flex md:w-64 shrink-0 flex-col justify-between h-screen sticky top-0 bg-[#FFFDF9] border-r border-[#DFD7CA] p-4">
        <div>
          <div className="px-2 pb-3 mb-3 border-b border-[#EDE6DA]">
            <p className="text-[11px] font-extrabold uppercase text-[#1B4332]">
              HCM Lite
            </p>
            <h2 className="text-base font-extrabold">{portalTitle}</h2>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={`w-full rounded-xl px-3 py-2 text-sm font-bold text-left transition cursor-pointer ${
                  activeTab === item.key
                    ? "bg-[#1B4332] text-white"
                    : "text-[#3D4C45] hover:bg-[#FAF7F2]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] hover:bg-[#1B4332] hover:text-white font-bold py-2 text-sm transition cursor-pointer"
        >
          <FiLogOut size={15} />
          <span>Logout</span>
        </button>
      </aside>

      {/* Right Column: Sticky Topbar + Scrollable Body */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 bg-[#FFFDF9] border-b border-[#DFD7CA] px-4 sm:px-6 flex items-center justify-between">
          <p className="text-sm font-extrabold text-[#1B4332] truncate">
            {portalTitle} — {currentLabel}
          </p>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold">{userName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl bg-[#1B4332] text-white font-bold px-3 py-1.5 text-xs cursor-pointer"
            >
              <FiLogOut size={13} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-6 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}