"use client";

import { FiHome } from "react-icons/fi";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardShell from "@/components/DashboardShell";
import RoleWelcomeCard from "@/components/RoleWelcomeCard";

const adminNav = [{ label: "Admin Dashboard", href: "/admin", icon: FiHome }];

export default function AdminPage() {
  return (
    <ProtectedRoute allowedRole="admin">
      <DashboardShell title="Admin Workspace" roleLabel="Admin" navItems={adminNav}>
        <RoleWelcomeCard
          badge="Admin Role"
          title="Welcome, Admin"
          description="You are logged in as Admin. Your role-based dashboard is active."
        />
      </DashboardShell>
    </ProtectedRoute>
  );
}