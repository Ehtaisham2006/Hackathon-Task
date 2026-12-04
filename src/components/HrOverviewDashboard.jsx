"use client";

import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import {
  FiArrowRight,
  FiCheckCircle,
  FiChevronRight,
  FiClock,
  FiCreditCard,
  FiFileText,
  FiLogIn,
  FiLogOut,
  FiSettings,
  FiUsers,
} from "react-icons/fi";
import { db } from "@/lib/firebase";
import { DEFAULT_ORG_RULES, getLocalDateStr } from "@/lib/hcmRules";

function getGreetingText() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function HrOverviewDashboard({
  userProfile,
  todayRecord,
  onQuickCheckIn,
  onQuickCheckOut,
  punchBusy = false,
  onSelectTab,
  refreshKey = 0,
}) {
  const [employees, setEmployees] = useState([]);
  const [todayLogs, setTodayLogs] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState(0);
  const [rules, setRules] = useState(DEFAULT_ORG_RULES);
  const [loading, setLoading] = useState(true);

  const todayStr = getLocalDateStr();

  useEffect(() => {
    const loadOverview = async () => {
      try {
        const [usersSnap, attSnap, corrSnap, cfgSnap] = await Promise.all([
          getDocs(collection(db, "users")),
          getDocs(query(collection(db, "attendance"), where("date", "==", todayStr))),
          getDocs(query(collection(db, "attendanceCorrections"), where("status", "==", "Pending"))),
          getDoc(doc(db, "organization", "config")),
        ]);

        setEmployees(usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setTodayLogs(attSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setPendingCorrections(corrSnap.size);
        if (cfgSnap.exists() && cfgSnap.data().rules) {
          setRules((prev) => ({ ...prev, ...cfgSnap.data().rules }));
        }
      } catch (err) {
        console.error("Failed to load HR overview:", err);
      } finally {
        setLoading(false);
      }
    };

    loadOverview();
  }, [todayStr, refreshKey]);

  const activeStaff = employees.filter((u) => u.isActive !== false && u.role !== "admin");
  const totalHeadcount = activeStaff.length;

  const logMap = new Map(todayLogs.map((l) => [l.employeeId, l]));
  const presentCount = activeStaff.filter((e) => logMap.get(e.id)?.status === "present").length;
  const lateCount = activeStaff.filter((e) => logMap.get(e.id)?.status === "late").length;
  const halfDayCount = activeStaff.filter((e) => logMap.get(e.id)?.status === "half_day").length;
  const checkedInCount = presentCount + lateCount + halfDayCount;
  const absentPendingCount = Math.max(0, totalHeadcount - checkedInCount);

  const attendanceRate =
    totalHeadcount > 0 ? Math.round((checkedInCount / totalHeadcount) * 100) : 0;

  const totalBasicSalary = activeStaff.reduce(
    (sum, emp) => sum + Number(emp.basicSalary || 0),
    0
  );
  const basicSalaryK = Math.round(totalBasicSalary / 1000);

  // Department headcount breakdown
  const deptCountsMap = {};
  activeStaff.forEach((emp) => {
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
  const isCheckedIn = Boolean(todayRecord?.checkInTime);
  const isCompleted = Boolean(todayRecord?.checkOutTime);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1B4332] via-[#23533D] to-[#2D6A4F] text-[#FFFDF9] p-6 sm:p-8 shadow-md">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-lg bg-white/15 px-2.5 py-1 uppercase tracking-wider text-white">
                HR Workspace
              </span>
              <span className="text-[#D8F3DC]">
                Shift: {rules.officeStart || "09:00"} - 18:00
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {greeting}, {userProfile?.name || "HR Specialist"}!
            </h1>

            <p className="text-sm text-[#E6F0EB]/90 font-medium leading-relaxed">
              Welcome to {rules.companyName || "HCM Lite"}. Manage your staff directory,
              track real-time attendance punches, and review correction requests.
            </p>
          </div>

          {/* Embedded Quick Punch Card */}
          <div className="w-full lg:w-64 shrink-0 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 p-4 text-center space-y-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#D8F3DC]">
              {isCompleted
                ? "Status: Shift Completed"
                : isCheckedIn
                ? `Checked In at ${todayRecord.checkInTime}`
                : "Status: Not In Yet"}
            </p>

            {!isCheckedIn ? (
              <button
                type="button"
                disabled={punchBusy}
                onClick={onQuickCheckIn}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFFDF9] hover:bg-[#F5F1EA] text-[#1B4332] font-extrabold py-2.5 px-4 text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <FiLogIn size={16} />
                <span>{punchBusy ? "Punching..." : "Clock In Now"}</span>
              </button>
            ) : !isCompleted ? (
              <button
                type="button"
                disabled={punchBusy}
                onClick={onQuickCheckOut}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FCE8E6] hover:bg-white text-[#9B1C1C] font-extrabold py-2.5 px-4 text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <FiLogOut size={16} />
                <span>{punchBusy ? "Punching..." : "Clock Out Now"}</span>
              </button>
            ) : (
              <div className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#D8F3DC] text-[#1B4332] font-extrabold py-2.5 px-4 text-sm">
                <FiCheckCircle size={16} />
                <span>{todayRecord.hoursWorked || 0} hrs logged</span>
              </div>
            )}

            <p className="text-[11px] font-medium text-[#D8F3DC]/90">
              Grace cutoff: {rules.officeStart} + {rules.graceMinutes}m
            </p>
          </div>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Total Headcount
              </p>
              <p className="text-3xl font-extrabold text-[#11221A] mt-2">
                {loading ? "—" : totalHeadcount}
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                {totalHeadcount} Active Staff
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiUsers size={18} />
            </div>
          </div>
          <p className="text-[11px] font-bold text-[#1B4332] mt-4">
            ✓ Directory synced
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Today&apos;s Attendance Rate
              </p>
              <p className="text-3xl font-extrabold text-[#11221A] mt-2">
                {loading ? "—" : `${attendanceRate}%`}
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                {checkedInCount} of {totalHeadcount} active checked in
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiClock size={18} />
            </div>
          </div>
          <p className="text-[11px] font-bold text-[#1B4332] mt-4">
            Real-time web punch logs
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Pending Corrections
              </p>
              <p className="text-3xl font-extrabold text-[#11221A] mt-2">
                {loading ? "—" : pendingCorrections}
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                {pendingCorrections === 0 ? "Queue all cleared" : "Needs HR approval"}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
              <FiFileText size={18} />
            </div>
          </div>
          <p className="text-[11px] font-bold text-[#1B4332] mt-4">
            {pendingCorrections === 0 ? "Up to date" : "Review in Attendance"}
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Monthly Basic Salary Base
              </p>
              <p className="text-3xl font-extrabold text-[#11221A] mt-2">
                {loading ? "—" : `PKR ${basicSalaryK}k`}
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                Across {deptEntries.length} department(s)
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiCreditCard size={18} />
            </div>
          </div>
          <p className="text-[11px] font-bold text-[#1B4332] mt-4">
            M3 salary profiles active
          </p>
        </div>
      </div>

      {/* Quick Action Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onSelectTab("directory")}
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-4 text-left shadow-xs card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiUsers size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Employee Directory</p>
              <p className="text-xs font-medium text-[#526059] truncate">
                Add staff, 360° profile &amp; CSV import
              </p>
            </div>
          </div>
          <FiChevronRight size={18} className="text-[#526059] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("attendance")}
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-4 text-left shadow-xs card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
              <FiClock size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Attendance &amp; Punch</p>
              <p className="text-xs font-medium text-[#526059] truncate">
                Daily ledger, shift terminal &amp; corrections
              </p>
            </div>
          </div>
          <FiChevronRight size={18} className="text-[#526059] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("org")}
          className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white p-4 text-left shadow-sm card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0">
              <FiSettings size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Organization Rules</p>
              <p className="text-xs text-[#D8F3DC] truncate">
                Office timings, geofence &amp; holidays
              </p>
            </div>
          </div>
          <FiArrowRight size={18} className="text-white shrink-0" />
        </button>
      </div>

      {/* 2 Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Attendance Status Breakdown */}
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs">
          <div className="mb-5">
            <h3 className="text-base font-extrabold">Today&apos;s Attendance Status Breakdown</h3>
            <p className="text-xs font-medium text-[#526059]">
              Live count across {totalHeadcount} active employee(s) for {todayStr}
            </p>
          </div>

          <div className="h-52 flex items-end justify-around gap-4 border-b border-l border-[#DFD7CA] px-4 pb-3 pt-4">
            {statusBars.map((bar) => {
              const heightPct = Math.round((bar.count / maxStatusCount) * 100);
              return (
                <div key={bar.label} className="flex-1 flex flex-col items-center justify-end h-full">
                  <span className="text-xs font-extrabold mb-1.5 text-[#11221A]">
                    {bar.count}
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

        {/* Department Staff Headcount */}
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs">
          <div className="mb-5">
            <h3 className="text-base font-extrabold">Department Staff Headcount</h3>
            <p className="text-xs font-medium text-[#526059]">
              Distribution of registered employees by department
            </p>
          </div>

          {deptEntries.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-[#526059] font-medium">
              No staff registered yet.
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

      {/* Salary Structure Breakdown Card (derived from M3 Employee Basic Salaries) */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-extrabold">Workforce Salary Structure Preview</h3>
            <p className="text-xs font-medium text-[#526059]">
              Aggregated Basic vs standard allowances (Basic 100%, HRA 40%, Medical 10%)
            </p>
          </div>
          <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#E6F0EB] text-[#1B4332]">
            Est. Gross: PKR {Math.round(totalBasicSalary * 1.5).toLocaleString()}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-4">
            <p className="text-xs font-bold text-[#526059]">Basic Salary Total</p>
            <p className="text-xl font-extrabold text-[#11221A] mt-1">
              PKR {totalBasicSalary.toLocaleString()}
            </p>
            <div className="mt-2 h-2 rounded-full bg-[#E6DFD3] overflow-hidden">
              <div className="h-full w-full bg-[#1B4332] rounded-full" />
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-4">
            <p className="text-xs font-bold text-[#526059]">House Rent Allowance (40%)</p>
            <p className="text-xl font-extrabold text-[#11221A] mt-1">
              PKR {Math.round(totalBasicSalary * 0.4).toLocaleString()}
            </p>
            <div className="mt-2 h-2 rounded-full bg-[#E6DFD3] overflow-hidden">
              <div className="h-full w-2/5 bg-[#2D6A4F] rounded-full" />
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-4">
            <p className="text-xs font-bold text-[#526059]">Medical Allowance (10%)</p>
            <p className="text-xl font-extrabold text-[#11221A] mt-1">
              PKR {Math.round(totalBasicSalary * 0.1).toLocaleString()}
            </p>
            <div className="mt-2 h-2 rounded-full bg-[#E6DFD3] overflow-hidden">
              <div className="h-full w-1/6 bg-[#52B788] rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
