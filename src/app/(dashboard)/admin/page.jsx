"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { FiLogOut } from "react-icons/fi";
import { auth, db } from "@/lib/firebase";
import RoleSidebar from "@/components/RoleSidebar";
import RoleWelcomeCard from "@/components/RoleWelcomeCard";
import OrgSettingsCard from "@/components/OrgSettingsCard";
import OrgListManagerCard from "@/components/OrgListManagerCard";
import LeaveQuotasCard from "@/components/LeaveQuotasCard";
import EmployeeDirectoryCard from "@/components/EmployeeDirectoryCard";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("org");
  const [adminName, setAdminName] = useState("Admin");

  const navItems = [
    { key: "org", label: "Organization Setup" },
    { key: "directory", label: "Employee Directory" },
    { key: "overview", label: "Dashboard Overview" },
  ];

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data().name) {
          setAdminName(snap.data().name);
        }
      } catch (err) {
        console.error("Failed to load admin profile:", err);
      }
    });

    return () => unsub();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } finally {
      router.push("/login");
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <RoleSidebar
        portalTitle="Admin Portal"
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        items={navItems}
      />

      <div className="flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] px-5 py-3.5 shadow-sm">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#526059]">
            Workspace:{" "}
            <span className="text-[#1B4332]">
              {activeTab === "org"
                ? "Organization Setup"
                : activeTab === "directory"
                ? "Employee Directory"
                : "Dashboard Overview"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-[#11221A]">{adminName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-3.5 py-1.5 text-xs transition cursor-pointer"
            >
              <FiLogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </div>

        <RoleWelcomeCard
          badge="Admin Role"
          title="Organization Setup — Admin"
          description="Configure company rules, departments, designations, leave quotas, and holidays."
        />

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab("org")}
              className="text-left rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-5 shadow-sm transition cursor-pointer"
            >
              <p className="text-xs font-extrabold uppercase text-[#526059]">
                M2 Config
              </p>
              <p className="text-lg font-extrabold text-[#11221A] mt-1">
                Organization Setup &amp; Quotas
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                Edit company rules, departments, designations, quotas &amp; holidays.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("directory")}
              className="text-left rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-5 shadow-sm transition cursor-pointer"
            >
              <p className="text-xs font-extrabold uppercase text-[#526059]">
                M3 Directory
              </p>
              <p className="text-lg font-extrabold text-[#11221A] mt-1">
                Employee Directory
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                View and manage employee profiles, roles, and active status.
              </p>
            </button>
          </div>
        )}

        {activeTab === "org" && (
          <div className="space-y-6">
            <OrgSettingsCard />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <OrgListManagerCard
                fieldKey="departments"
                title="Departments"
                subtitle="Add or remove company departments."
                placeholder="e.g. Engineering, HR, Operations"
                initialItems={["Engineering", "Human Resources"]}
              />

              <OrgListManagerCard
                fieldKey="designations"
                title="Designations"
                subtitle="Manage job titles across the organization."
                placeholder="e.g. Software Engineer, HR Lead"
                initialItems={["Software Engineer", "HR Officer"]}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <LeaveQuotasCard />

              <OrgListManagerCard
                fieldKey="holidays"
                title="Public Holidays"
                subtitle="Add company or public holidays."
                placeholder="e.g. Aug 14 - Independence Day"
                initialItems={["Aug 14 - Independence Day"]}
              />
            </div>
          </div>
        )}

        {activeTab === "directory" && <EmployeeDirectoryCard canEdit />}
      </div>
    </div>
  );
}