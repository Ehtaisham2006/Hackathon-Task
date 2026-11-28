"use client";

import { FiHome } from "react-icons/fi";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardShell from "@/components/DashboardShell";
import RoleWelcomeCard from "@/components/RoleWelcomeCard";

const hrNav = [{ label: "HR Dashboard", href: "/hr", icon: FiHome }];

export default function HrPage() {
  return (
    <ProtectedRoute allowedRole="hr">
      <DashboardShell title="HR Workspace" roleLabel="HR" navItems={hrNav}>
        <RoleWelcomeCard
          badge="HR Role"
          title="Welcome, HR"
          description="You are logged in as HR. Your role-based dashboard is active."
        />
      </DashboardShell>
    </ProtectedRoute>
  );
}