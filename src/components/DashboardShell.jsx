"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { FiCheckCircle, FiLogIn, FiLogOut, FiMenu, FiShield, FiX } from "react-icons/fi";
import { auth } from "@/lib/firebase";
import BrandLogo from "@/components/BrandLogo";

export default function DashboardShell({
  portalTitle,
  companyName = "HCM Lite",
  userName = "User",
  userRole = "",
  activeTab,
  onSelectTab,
  navItems = [],
  quickAction,
  children,
}) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } finally {
      router.push("/login");
    }
  };

  const handleSelect = (key) => {
    onSelectTab(key);
    setMobileMenuOpen(false);
  };

  const currentLabel =
    navItems.find((item) => item.key === activeTab)?.label || "Dashboard";

  const todayDisplay = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const userInitial = (userName || "U")[0].toUpperCase();

  const renderNavLinks = () => (
    <nav className="space-y-1.5">
      {navItems.map((item) => {
        const isActive = activeTab === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => handleSelect(item.key)}
            className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold text-left transition cursor-pointer ${
              isActive
                ? "bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white shadow-sm"
                : "text-[#3D4C45] hover:bg-[#FAF7F2] hover:text-[#11221A]"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </span>
            {item.badge > 0 && (
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-extrabold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[#FEF3C7] text-[#92400E]"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen w-full bg-[#F5F1EA] text-[#11221A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 shrink-0 flex-col justify-between h-screen sticky top-0 bg-[#FFFDF9] border-r border-[#DFD7CA] p-4">
        <div>
          <div className="px-2 pb-3 mb-4 border-b border-[#EDE6DA]">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#526059]">
              {portalTitle}
            </p>
          </div>
          {renderNavLinks()}
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
            <p className="text-xs font-extrabold text-[#1B4332] flex items-center gap-1.5">
              <FiShield size={14} />
              <span>HCM Lite M1–M4</span>
            </p>
            <p className="text-[11px] font-medium text-[#526059] mt-1 leading-relaxed">
              Auth, organization rules, employee directory &amp; attendance punches active.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] hover:bg-[#FCE8E6] hover:text-[#9B1C1C] hover:border-[#F5C2C0] font-bold py-2.5 text-sm transition cursor-pointer"
          >
            <FiLogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#11221A]/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[82vw] bg-[#FFFDF9] h-full p-4 flex flex-col justify-between border-r border-[#DFD7CA] animate-slide-left">
            <div>
              <div className="flex items-center justify-between px-2 pb-3 mb-4 border-b border-[#EDE6DA]">
                <div className="flex items-center gap-2.5">
                  <BrandLogo size={32} />
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1B4332]">
                      {companyName}
                    </p>
                    <h2 className="text-sm font-extrabold">{portalTitle}</h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-[#FAF7F2] cursor-pointer"
                >
                  <FiX size={18} />
                </button>
              </div>
              {renderNavLinks()}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] hover:bg-[#FCE8E6] hover:text-[#9B1C1C] font-bold py-2.5 text-sm transition cursor-pointer"
            >
              <FiLogOut size={15} />
              <span>Sign Out</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-[#FFFDF9]/95 backdrop-blur-xs border-b border-[#DFD7CA] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] text-[#11221A] cursor-pointer"
              aria-label="Open menu"
            >
              <FiMenu size={18} />
            </button>

            <BrandLogo size={36} />

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-extrabold text-[#11221A] truncate">
                  {companyName}
                </p>
                <span className="hidden sm:inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#E6F0EB] text-[#1B4332]">
                  HCML
                </span>
              </div>
              <p className="text-[11px] font-semibold text-[#526059] truncate">
                {todayDisplay} • {currentLabel}
              </p>
            </div>
          </div>

          {/* Center/Right Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            {quickAction && (
              <button
                type="button"
                onClick={quickAction.onClick}
                disabled={quickAction.disabled}
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer disabled:opacity-60 ${
                  quickAction.done
                    ? "bg-[#E6F0EB] border-[#1B4332]/20 text-[#1B4332]"
                    : "bg-[#FAF7F2] border-[#CFC6B8] hover:border-[#1B4332] text-[#11221A]"
                }`}
              >
                {quickAction.done ? <FiCheckCircle size={14} /> : <FiLogIn size={14} />}
                <span>{quickAction.label}</span>
              </button>
            )}

            {userRole && (
              <span className="hidden sm:inline-flex items-center rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] px-3 py-1.5 text-xs font-extrabold uppercase text-[#1B4332]">
                {userRole}
              </span>
            )}

            <div
              title={userName}
              className="h-8 w-8 rounded-full bg-[#1B4332] text-white flex items-center justify-center text-xs font-extrabold shadow-xs"
            >
              {userInitial}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] hover:bg-[#FCE8E6] hover:text-[#9B1C1C] font-bold px-2.5 py-1.5 text-xs transition cursor-pointer"
            >
              <FiLogOut size={14} />
              <span className="hidden lg:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
