"use client";

import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import {
  FiArrowRight,
  FiChevronRight,
  FiClock,
  FiMapPin,
  FiSettings,
  FiShield,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import { db } from "@/lib/firebase";
import { DEFAULT_ORG_RULES, DEFAULT_QUOTAS, getLocalDateStr } from "@/lib/hcmRules";

function getGreetingText() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function AdminOverviewDashboard({ userProfile, onSelectTab }) {
  const [users, setUsers] = useState([]);
  const [todayLogs, setTodayLogs] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState(0);
  const [orgConfig, setOrgConfig] = useState({
    rules: DEFAULT_ORG_RULES,
    quotas: DEFAULT_QUOTAS,
    departments: [],
    holidays: [],
  });
  const [loading, setLoading] = useState(true);

  const todayStr = getLocalDateStr();

  useEffect(() => {
    const loadAdminOverview = async () => {
      try {
        const [usersSnap, attSnap, corrSnap, cfgSnap] = await Promise.all([
          getDocs(collection(db, "users")),
          getDocs(query(collection(db, "attendance"), where("date", "==", todayStr))),
          getDocs(query(collection(db, "attendanceCorrections"), where("status", "==", "Pending"))),
          getDoc(doc(db, "organization", "config")),
        ]);

        setUsers(usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setTodayLogs(attSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setPendingCorrections(corrSnap.size);

        if (cfgSnap.exists()) {
          const cfg = cfgSnap.data();
          setOrgConfig({
            rules: { ...DEFAULT_ORG_RULES, ...(cfg.rules || {}) },
            quotas: { ...DEFAULT_QUOTAS, ...(cfg.quotas || {}) },
            departments: Array.isArray(cfg.departments) ? cfg.departments : [],
            holidays: Array.isArray(cfg.holidays) ? cfg.holidays : [],
          });
        }
      } catch (err) {
        console.error("Failed to load admin overview:", err);
      } finally {
        setLoading(false);
      }
    };

    loadAdminOverview();
  }, [todayStr]);

  const activeUsers = users.filter((u) => u.isActive !== false);
  const staffUsers = activeUsers.filter((u) => u.role !== "admin");
  const hrCount = activeUsers.filter((u) => u.role === "hr").length;
  const employeeCount = activeUsers.filter((u) => u.role === "employee").length;
  const deactivatedCount = users.filter((u) => u.isActive === false).length;

  const logMap = new Map(todayLogs.map((l) => [l.employeeId, l]));
  const presentCount = staffUsers.filter((e) => logMap.get(e.id)?.status === "present").length;
  const lateCount = staffUsers.filter((e) => logMap.get(e.id)?.status === "late").length;
  const halfDayCount = staffUsers.filter((e) => logMap.get(e.id)?.status === "half_day").length;
  const checkedInCount = presentCount + lateCount + halfDayCount;
  const absentPendingCount = Math.max(0, staffUsers.length - checkedInCount);

  const attendanceRate =
    staffUsers.length > 0 ? Math.round((checkedInCount / staffUsers.length) * 100) : 0;

  const deptCountsMap = {};
  staffUsers.forEach((emp) => {
    const dept = emp.department || "Unassigned";
    deptCountsMap[dept] = (deptCountsMap[dept] || 0) + 1;
  });
  const deptEntries = Object.entries(deptCountsMap).sort((a, b) => b[1] - a[1]);
  const maxDeptCount = Math.max(1, ...deptEntries.map((d) => d[1]));

  const statusBars = [
    { label: "Present", count: presentCount, color: "bg-[#1B4332]" },
    { label: "Late Arrival", count: lateCount, color: "bg-[#D97706]" },
    { label: "Half Day", count: halfDayCount, color: "bg-[#0284C7]" },
    { label: "Absent / Pending", count: absentPendingCount, color: "bg-[#DC2626]" },
  ];
  const maxStatusCount = Math.max(1, ...statusBars.map((s) => s.count));

  const greeting = getGreetingText();
  const { rules, quotas, departments, holidays } = orgConfig;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1B4332] via-[#23533D] to-[#2D6A4F] text-[#FFFDF9] p-6 sm:p-8 shadow-md">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-lg bg-white/15 px-2.5 py-1 uppercase tracking-wider text-white">
                Admin Governance
              </span>
              <span className="text-[#D8F3DC]">
                {rules.companyName || "HCM Lite"} • Shift: {rules.officeStart || "09:00"} - 18:00
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {greeting}, {userProfile?.name || "System Admin"}!
            </h1>

            <p className="text-sm text-[#E6F0EB]/90 font-medium leading-relaxed">
              Company-level control panel. Configure organization rules &amp; GPS geofence,
              provision HR logins, monitor staff records, and oversee daily attendance.
            </p>
          </div>

          <div className="w-full lg:w-64 shrink-0 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 p-4 text-center space-y-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#D8F3DC]">
              {activeUsers.length} Active Accounts • {hrCount} HR
            </p>

            <button
              type="button"
              onClick={() => onSelectTab("access")}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFFDF9] hover:bg-[#F5F1EA] text-[#1B4332] font-extrabold py-2.5 px-4 text-sm shadow-sm transition cursor-pointer"
            >
              <FiShield size={16} />
              <span>Manage Users &amp; Access</span>
            </button>

            <p className="text-[11px] font-medium text-[#D8F3DC]/90">
              Grace: {rules.graceMinutes}m • Radius: {rules.officeRadiusMeters}m
            </p>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Total Workforce
              </p>
              <p className="text-3xl font-extrabold text-[#11221A] mt-2">
                {loading ? "—" : staffUsers.length}
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                {employeeCount} Employees • {hrCount} HR
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiUsers size={18} />
            </div>
          </div>
          <p className="text-[11px] font-bold text-[#1B4332] mt-4">
            {deactivatedCount} deactivated login(s)
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Today&apos;s Attendance
              </p>
              <p className="text-3xl font-extrabold text-[#11221A] mt-2">
                {loading ? "—" : `${attendanceRate}%`}
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                {checkedInCount} of {staffUsers.length} checked in
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiClock size={18} />
            </div>
          </div>
          <p className="text-[11px] font-bold text-[#1B4332] mt-4">
            {pendingCorrections} pending correction(s)
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Departments &amp; Holidays
              </p>
              <p className="text-3xl font-extrabold text-[#11221A] mt-2">
                {loading ? "—" : departments.length}
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                Configured departments
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
              <FiSettings size={18} />
            </div>
          </div>
          <p className="text-[11px] font-bold text-[#1B4332] mt-4">
            {holidays.length} public holiday(s) listed
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Office Geofence
              </p>
              <p className="text-3xl font-extrabold text-[#11221A] mt-2">
                {rules.officeRadiusMeters}m
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                Weekend: {rules.weekend}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiMapPin size={18} />
            </div>
          </div>
          <p className="text-[11px] font-bold text-[#1B4332] mt-4">
            Half-day under {rules.halfDayHours} hrs
          </p>
        </div>
      </div>

      {/* Quick Action Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onSelectTab("org")}
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-4 text-left shadow-xs card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiSettings size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Organization Setup</p>
              <p className="text-xs font-medium text-[#526059] truncate">
                Rules, GPS location, depts &amp; quotas
              </p>
            </div>
          </div>
          <FiChevronRight size={18} className="text-[#526059] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("directory")}
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-4 text-left shadow-xs card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
              <FiUserCheck size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Employee Directory</p>
              <p className="text-xs font-medium text-[#526059] truncate">
                Inspect staff &amp; Employee 360° profiles
              </p>
            </div>
          </div>
          <FiChevronRight size={18} className="text-[#526059] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("attendance")}
          className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white p-4 text-left shadow-sm card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0">
              <FiClock size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Attendance Board</p>
              <p className="text-xs text-[#D8F3DC] truncate">
                Daily attendance &amp; correction logs
              </p>
            </div>
          </div>
          <FiArrowRight size={18} className="text-white shrink-0" />
        </button>
      </div>

      {/* 2 Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs">
          <div className="mb-5">
            <h3 className="text-base font-extrabold">Today&apos;s Company Attendance Breakdown</h3>
            <p className="text-xs font-medium text-[#526059]">
              Live punch status across {staffUsers.length} active staff for {todayStr}
            </p>
          </div>

          <div className="h-52 flex items-end justify-around gap-4 border-b border-l border-[#DFD7CA] px-4 pb-3 pt-4">
            {statusBars.map((bar) => {
              const heightPct = Math.round((bar.count / maxStatusCount) * 100);
              return (
                <div key={bar.label} className="flex-1 flex flex-col items-center justify-end h-full">
                  <span className="text-xs font-extrabold mb-1.5 text-[#11221A]">
                    {loading ? "—" : bar.count}
                  </span>
                  <div className="w-full max-w-[54px] h-36 flex items-end justify-center">
                    <div
                      style={{ height: `${Math.max(bar.count > 0 ? 12 : 4, heightPct)}%` }}
                      className={`w-full rounded-t-xl ${bar.color} transition-all duration-500`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-around gap-2 pt-2.5 text-center">
            {statusBars.map((bar) => (
              <span key={bar.label} className="flex-1 text-[11px] font-bold text-[#526059] truncate">
                {bar.label}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs">
          <div className="mb-5">
            <h3 className="text-base font-extrabold">Department Staff Headcount</h3>
            <p className="text-xs font-medium text-[#526059]">
              Active personnel distribution across departments
            </p>
          </div>

          {deptEntries.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-[#526059] font-medium">
              No active staff registered yet.
            </div>
          ) : (
            <div className="space-y-4">
              {deptEntries.map(([dept, count]) => {
                const widthPct = Math.round((count / maxDeptCount) * 100);
                return (
                  <div key={dept} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#11221A]">{dept}</span>
                      <span className="text-[#1B4332]">{count} staff</span>
                    </div>
                    <div className="h-6 w-full rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(8, widthPct)}%` }}
                        className="h-full rounded-xl bg-gradient-to-r from-[#1B4332] to-[#40916C] transition-all duration-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Policy & Quotas Snapshot */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-extrabold">Active Leave &amp; Shift Policy Snapshot</h3>
            <p className="text-xs font-medium text-[#526059]">
              Current M2 organization rules applied to all employees
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab("org")}
            className="text-xs font-bold text-[#1B4332] underline cursor-pointer"
          >
            Edit Policies →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
            <p className="font-bold text-[#526059]">Annual Leave</p>
            <p className="text-lg font-extrabold text-[#11221A] mt-0.5">{quotas.annual} days/yr</p>
          </div>
          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
            <p className="font-bold text-[#526059]">Sick Leave</p>
            <p className="text-lg font-extrabold text-[#11221A] mt-0.5">{quotas.sick} days/yr</p>
          </div>
          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
            <p className="font-bold text-[#526059]">Casual Leave</p>
            <p className="text-lg font-extrabold text-[#11221A] mt-0.5">{quotas.casual} days/yr</p>
          </div>
          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
            <p className="font-bold text-[#526059]">Office Hours</p>
            <p className="text-lg font-extrabold text-[#1B4332] mt-0.5">
              {rules.officeStart} (+{rules.graceMinutes}m)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
