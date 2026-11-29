"use client";

import { FiHome } from "react-icons/fi";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardShell from "@/components/DashboardShell";
import RoleWelcomeCard from "@/components/RoleWelcomeCard";
import OrgListManagerCard from "@/components/OrgListManagerCard";
import LeaveQuotasCard from "@/components/LeaveQuotasCard";

const hrNav = [{ label: "HR Dashboard", href: "/hr", icon: FiHome }];

export default function HrPage() {
  return (
    <ProtectedRoute allowedRole="hr">
      <DashboardShell title="HR Workspace" roleLabel="HR" navItems={hrNav}>
        <div className="space-y-6">
          <RoleWelcomeCard
            badge="HR Role"
            title="Organization Overview — HR"
            description="View company structure, leave quotas, and holidays configured by Admin."
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <OrgListManagerCard
              title="Departments"
              subtitle="Configured company departments (view only)."
              initialItems={["Engineering", "Human Resources"]}
              readOnly
            />

            <OrgListManagerCard
              title="Designations"
              subtitle="Configured job designations (view only)."
              initialItems={["Software Engineer", "HR Officer"]}
              readOnly
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LeaveQuotasCard readOnly />

            <OrgListManagerCard
              title="Public Holidays"
              subtitle="Configured holidays list (view only)."
              initialItems={["Aug 14 - Independence Day"]}
              readOnly
            />
          </div>
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}