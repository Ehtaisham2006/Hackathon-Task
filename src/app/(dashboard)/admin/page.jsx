"use client";

import { FiHome } from "react-icons/fi";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardShell from "@/components/DashboardShell";
import RoleWelcomeCard from "@/components/RoleWelcomeCard";
import OrgSettingsCard from "@/components/OrgSettingsCard";
import OrgListManagerCard from "@/components/OrgListManagerCard";
import LeaveQuotasCard from "@/components/LeaveQuotasCard";

const adminNav = [{ label: "Admin Dashboard", href: "/admin", icon: FiHome }];

export default function AdminPage() {
  return (
    <ProtectedRoute allowedRole="admin">
      <DashboardShell title="Admin Workspace" roleLabel="Admin" navItems={adminNav}>
        <div className="space-y-6">
          <RoleWelcomeCard
            badge="Admin Role"
            title="Organization Setup — Admin"
            description="Configure company rules, departments, designations, leave quotas, and holidays."
          />

          <OrgSettingsCard />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <OrgListManagerCard
              title="Departments"
              subtitle="Add or remove company departments."
              placeholder="e.g. Engineering, HR, Operations"
              initialItems={["Engineering", "Human Resources"]}
            />

            <OrgListManagerCard
              title="Designations"
              subtitle="Manage job titles across the organization."
              placeholder="e.g. Software Engineer, HR Lead"
              initialItems={["Software Engineer", "HR Officer"]}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LeaveQuotasCard />

            <OrgListManagerCard
              title="Public Holidays"
              subtitle="Add company or public holidays."
              placeholder="e.g. Feb 5 - Kashmir Day"
              initialItems={["Aug 14 - Independence Day"]}
            />
          </div>
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}