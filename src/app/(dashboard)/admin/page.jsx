"use client";

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { FiClock, FiGrid, FiSettings, FiShield, FiUser, FiUsers } from "react-icons/fi";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardShell from "@/components/DashboardShell";
import AdminOverviewDashboard from "@/components/AdminOverviewDashboard";
import OrgSettingsCard from "@/components/OrgSettingsCard";
import OrgListManagerCard from "@/components/OrgListManagerCard";
import LeaveQuotasCard from "@/components/LeaveQuotasCard";
import EmployeeDirectoryCard from "@/components/EmployeeDirectoryCard";
import UserAccessCard from "@/components/UserAccessCard";
import ChangePasswordCard from "@/components/ChangePasswordCard";
import AttendanceBoardCard from "@/components/AttendanceBoardCard";
import AttendanceCorrectionsCard from "@/components/AttendanceCorrectionsCard";

export default function AdminDashboardPage() {
  const { userProfile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [companyName, setCompanyName] = useState("HCM Lite");

  useEffect(() => {
    const loadCompany = async () => {
      try {
        const snap = await getDoc(doc(db, "organization", "config"));
        if (snap.exists() && snap.data().rules?.companyName) {
          setCompanyName(snap.data().rules.companyName);
        }
      } catch (err) {
        console.error("Failed to load company name:", err);
      }
    };
    loadCompany();
  }, []);

  const navItems = [
    { key: "overview", label: "Dashboard", icon: <FiGrid size={17} /> },
    { key: "org", label: "Organization Setup", icon: <FiSettings size={17} /> },
    { key: "access", label: "Users & Access", icon: <FiShield size={17} /> },
    { key: "directory", label: "Employee Directory", icon: <FiUsers size={17} /> },
    { key: "attendance", label: "Attendance Board", icon: <FiClock size={17} /> },
    { key: "profile", label: "My Account", icon: <FiUser size={17} /> },
  ];

  return (
    <ProtectedRoute allowedRole="admin">
      <DashboardShell
        portalTitle="Admin Portal"
        companyName={companyName}
        userName={userProfile?.name || "Admin"}
        userRole="Admin"
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        navItems={navItems}
      >
        <div className="space-y-6">
          {activeTab === "overview" && (
            <AdminOverviewDashboard
              userProfile={userProfile}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === "org" && (
            <div className="space-y-6 animate-fade-up">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center">
                    <FiSettings size={19} />
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#11221A]">
                    Organization Setup &amp; Policies
                  </h2>
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#526059] mt-1">
                  Configure company timings, GPS office geofence, departments, designations, quotas, and holidays
                </p>
              </div>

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
                  initialItems={["Software Engineer", "HR Specialist"]}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <LeaveQuotasCard />

                <OrgListManagerCard
                  fieldKey="holidays"
                  title="Public Holidays"
                  subtitle="Add dated company or public holidays."
                  placeholder="e.g. Independence Day"
                  isHolidayList
                />
              </div>
            </div>
          )}

          {activeTab === "access" && (
            <div className="space-y-6 animate-fade-up">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center">
                    <FiShield size={19} />
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#11221A]">
                    Users &amp; Access Control
                  </h2>
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#526059] mt-1">
                  Provision HR specialist logins, activate/deactivate accounts, and send password resets
                </p>
              </div>

              <UserAccessCard />
            </div>
          )}

          {activeTab === "directory" && <EmployeeDirectoryCard canEdit={false} />}

          {activeTab === "attendance" && (
            <div className="space-y-6 animate-fade-up">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center">
                    <FiClock size={19} />
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#11221A]">
                    Attendance Board &amp; Corrections
                  </h2>
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#526059] mt-1">
                  Monitor company-wide daily check-ins and inspect attendance correction logs (view only)
                </p>
              </div>

              <AttendanceBoardCard />
              <AttendanceCorrectionsCard mode="admin" userProfile={userProfile} />
            </div>
          )}

          {activeTab === "profile" && (
            <div className="space-y-6 animate-fade-up">
              <div className="rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#1B4332] to-[#2D6A4F] text-white flex items-center justify-center font-extrabold text-lg">
                  {(userProfile?.name || "A")[0].toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-[#11221A]">
                    {userProfile?.name || "System Administrator"}
                  </h2>
                  <p className="text-xs font-semibold text-[#526059]">
                    {userProfile?.email || "—"} • {companyName} (ADMIN)
                  </p>
                </div>
              </div>

              <ChangePasswordCard onChanged={refreshProfile} />
            </div>
          )}
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
