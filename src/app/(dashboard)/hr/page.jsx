"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import DashboardShell from "@/components/DashboardShell";
import RoleWelcomeCard from "@/components/RoleWelcomeCard";
import EmployeeDirectoryCard from "@/components/EmployeeDirectoryCard";
import OrgSettingsCard from "@/components/OrgSettingsCard";
import OrgListManagerCard from "@/components/OrgListManagerCard";
import LeaveQuotasCard from "@/components/LeaveQuotasCard";

export default function HrPage() {
  const [activeTab, setActiveTab] = useState("directory");
  const [hrName, setHrName] = useState("HR Specialist");

  const navItems = [
    { key: "directory", label: "Employee Directory" },
    { key: "overview", label: "Dashboard Overview" },
    { key: "org", label: "Organization Setup" },
  ];

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists() && snap.data().name) {
        setHrName(snap.data().name);
      }
    });
    return () => unsub();
  }, []);

  return (
    <DashboardShell
      portalTitle="HR Portal"
      userName={hrName}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      navItems={navItems}
    >
      <div className="space-y-6">
        <RoleWelcomeCard
          badge="HR Role"
          title="HR Workspace"
          description="Manage employee profiles, roles, departments, and review organization setup."
        />

        {activeTab === "directory" && <EmployeeDirectoryCard canEdit />}

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab("directory")}
              className="text-left rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-5 transition cursor-pointer"
            >
              <p className="text-xs font-extrabold uppercase text-[#526059]">
                M3 Module
              </p>
              <p className="text-lg font-extrabold mt-1">Employee Directory</p>
              <p className="text-xs text-[#526059] mt-1">
                Search employees, update department, designation, role &amp; status.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("org")}
              className="text-left rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-5 transition cursor-pointer"
            >
              <p className="text-xs font-extrabold uppercase text-[#526059]">
                M2 Config
              </p>
              <p className="text-lg font-extrabold mt-1">Organization Setup</p>
              <p className="text-xs text-[#526059] mt-1">
                View rules, departments, designations, quotas &amp; holidays.
              </p>
            </button>
          </div>
        )}

        {activeTab === "org" && (
          <div className="space-y-6">
            <OrgSettingsCard readOnly />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <OrgListManagerCard
                fieldKey="departments"
                title="Departments"
                subtitle="Configured company departments (view only)."
                initialItems={["Engineering", "Human Resources"]}
                readOnly
              />
              <OrgListManagerCard
                fieldKey="designations"
                title="Designations"
                subtitle="Configured job designations (view only)."
                initialItems={["Software Engineer", "HR Officer"]}
                readOnly
              />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <LeaveQuotasCard readOnly />
              <OrgListManagerCard
                fieldKey="holidays"
                title="Public Holidays"
                subtitle="Configured holidays list (view only)."
                initialItems={["Aug 14 - Independence Day"]}
                readOnly
              />
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}