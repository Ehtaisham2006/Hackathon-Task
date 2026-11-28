"use client";

import { FiHome } from "react-icons/fi";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardShell from "@/components/DashboardShell";
import RoleWelcomeCard from "@/components/RoleWelcomeCard";

const employeeNav = [{ label: "Employee Dashboard", href: "/employee", icon: FiHome }];

export default function EmployeePage() {
  return (
    <ProtectedRoute allowedRole="employee">
      <DashboardShell
        title="Employee Workspace"
        roleLabel="Employee"
        navItems={employeeNav}
      >
        <RoleWelcomeCard
          badge="Employee Role"
          title="Welcome, Employee"
          description="You are logged in as Employee. Your role-based dashboard is active."
        />
      </DashboardShell>
    </ProtectedRoute>
  );
}