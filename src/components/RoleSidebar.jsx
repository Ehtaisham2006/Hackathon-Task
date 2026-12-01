"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import {
  FiGrid,
  FiLayers,
  FiLogOut,
  FiSettings,
  FiUsers,
} from "react-icons/fi";
import { auth } from "@/lib/firebase";

export default function RoleSidebar({
  portalTitle,
  activeTab,
  onSelectTab,
  items = [],
}) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } finally {
      router.push("/login");
    }
  };

  const getIcon = (key) => {
    switch (key) {
      case "directory":
        return <FiUsers size={17} />;
      case "org":
        return <FiSettings size={17} />;
      case "modules":
        return <FiLayers size={17} />;
      default:
        return <FiGrid size={17} />;
    }
  };

  return (
    <aside className="w-full md:w-64 shrink-0 rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-4 shadow-sm text-[#11221A] flex flex-col justify-between h-fit">
      <div>
        <div className="px-3 py-2 mb-3 border-b border-[#EDE6DA]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1B4332]">
            HCM Lite
          </p>
          <h2 className="text-base font-extrabold text-[#11221A] mt-0.5">
            {portalTitle}
          </h2>
        </div>

        <nav className="space-y-1.5">
          {items.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold text-left transition cursor-pointer ${
                  isActive
                    ? "bg-[#1B4332] text-white shadow-xs"
                    : "text-[#3D4C45] hover:bg-[#FAF7F2] hover:text-[#11221A]"
                }`}
              >
                {getIcon(item.key)}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 pt-3 border-t border-[#EDE6DA] space-y-1 text-xs font-bold text-[#526059]">
          <Link
            href="/login"
            className={`block rounded-lg px-3 py-1.5 hover:bg-[#FAF7F2] ${
              pathname === "/login" ? "text-[#1B4332]" : ""
            }`}
          >
            Switch Account (/login)
          </Link>
        </div>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="mt-4 w-full flex items-center justify-center gap-2 rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] hover:bg-[#FCE8E6] hover:text-[#9B1C1C] text-[#11221A] font-bold py-2.5 text-sm transition cursor-pointer"
      >
        <FiLogOut size={16} />
        <span>Sign Out</span>
      </button>
    </aside>
  );
}