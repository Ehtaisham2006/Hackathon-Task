"use client";

import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import {
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiChevronRight,
  FiClock,
  FiEdit3,
  FiLogIn,
  FiLogOut,
  FiUser,
} from "react-icons/fi";
import { db } from "@/lib/firebase";
import { DEFAULT_ORG_RULES, DEFAULT_QUOTAS, getLocalDateStr } from "@/lib/hcmRules";

function getGreetingText() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function EmployeeOverviewDashboard({
  userProfile,
  todayRecord,
  onQuickCheckIn,
  onQuickCheckOut,
  punchBusy = false,
  onSelectTab,
  onOpenCorrections,
  refreshKey = 0,
}) {
  const [rules, setRules] = useState(DEFAULT_ORG_RULES);
  const [quotas, setQuotas] = useState(DEFAULT_QUOTAS);
  const [myRecords, setMyRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const uid = userProfile?.id;
  const currentMonth = getLocalDateStr().slice(0, 7);

  useEffect(() => {
    if (!uid) return;
    const loadEmployeeOverview = async () => {
      try {
        const [cfgSnap, attSnap] = await Promise.all([
          getDoc(doc(db, "organization", "config")),
          getDocs(query(collection(db, "attendance"), where("employeeId", "==", uid))),
        ]);

        if (cfgSnap.exists()) {
          const cfg = cfgSnap.data();
          if (cfg.rules) setRules((prev) => ({ ...prev, ...cfg.rules }));
          if (cfg.quotas) setQuotas((prev) => ({ ...prev, ...cfg.quotas }));
        }

        const list = attSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        setMyRecords(list);
      } catch (err) {
        console.error("Failed to load employee overview:", err);
      } finally {
        setLoading(false);
      }
    };

    loadEmployeeOverview();
  }, [uid, refreshKey]);

  const monthRecords = myRecords.filter((r) => (r.date || "").startsWith(currentMonth));
  const presentCount = monthRecords.filter((r) => r.status === "present").length;
  const lateCount = monthRecords.filter((r) => r.status === "late").length;
  const halfDayCount = monthRecords.filter((r) => r.status === "half_day").length;
  const missingOutCount = monthRecords.filter(
    (r) => !r.checkOutTime && r.date < getLocalDateStr()
  ).length;

  const statusBars = [
    { label: "Present", count: presentCount, color: "bg-[#1B4332]" },
    { label: "Late Arrival", count: lateCount, color: "bg-[#D97706]" },
    { label: "Half Day", count: halfDayCount, color: "bg-[#0284C7]" },
    { label: "Missing Out", count: missingOutCount, color: "bg-[#DC2626]" },
  ];
  const maxStatusCount = Math.max(1, ...statusBars.map((s) => s.count));

  const recentWorkDays = myRecords.slice(0, 5);
  const maxHours = Math.max(8, ...recentWorkDays.map((r) => Number(r.hoursWorked || 0)));

  const greeting = getGreetingText();
  const isCheckedIn = Boolean(todayRecord?.checkInTime);
  const isCompleted = Boolean(todayRecord?.checkOutTime);

  const punchStatusHeadline = isCompleted
    ? "Shift Completed"
    : isCheckedIn
    ? "Checked In"
    : "Not Checked In";

  const punchStatusSub = isCompleted
    ? `${todayRecord.hoursWorked || 0} hrs logged today`
    : isCheckedIn
    ? `Punched in at ${todayRecord.checkInTime}`
    : `Shift starts at ${rules.officeStart || "09:00"}`;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1B4332] via-[#23533D] to-[#2D6A4F] text-[#FFFDF9] p-6 sm:p-8 shadow-md">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-lg bg-white/15 px-2.5 py-1 uppercase tracking-wider text-white">
                Employee Workspace
              </span>
              <span className="text-[#D8F3DC]">
                Shift: {rules.officeStart || "09:00"} - 18:00
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {greeting}, {userProfile?.name || "Employee"}!
            </h1>

            <p className="text-sm text-[#E6F0EB]/90 font-medium leading-relaxed">
              Welcome to {rules.companyName || "HCM Lite"}. Record your daily attendance punches,
              view your monthly calendar, request corrections, and update your profile.
            </p>
          </div>

          {/* Embedded Quick Punch Box */}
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

      {/* 4 KPI Stat Cards (M2 Quotas + M4 Punch Status) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Today&apos;s Punch Status
              </p>
              <p className="text-2xl font-extrabold text-[#11221A] mt-2">
                {punchStatusHeadline}
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">{punchStatusSub}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#FCE8E6] text-[#9B1C1C] flex items-center justify-center shrink-0">
              <FiClock size={18} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Annual Leave Quota
              </p>
              <p className="text-2xl font-extrabold text-[#11221A] mt-2">
                {quotas.annual} Days
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                Full year paid quota
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiCalendar size={18} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Casual Leave Quota
              </p>
              <p className="text-2xl font-extrabold text-[#11221A] mt-2">
                {quotas.casual} Days
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                Short-notice personal days
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
              <FiCalendar size={18} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#526059]">
                Sick Leave Quota
              </p>
              <p className="text-2xl font-extrabold text-[#11221A] mt-2">
                {quotas.sick} Days
              </p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                Medical allowance
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiCalendar size={18} />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Row (Strictly M1-M4) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onSelectTab("attendance")}
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-4 text-left shadow-xs card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center shrink-0">
              <FiClock size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Attendance &amp; Punch</p>
              <p className="text-xs font-medium text-[#526059] truncate">
                Punch in/out, log history &amp; calendar
              </p>
            </div>
          </div>
          <FiChevronRight size={18} className="text-[#526059] shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenCorrections}
          className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] hover:border-[#1B4332] p-4 text-left shadow-xs card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
              <FiEdit3 size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Correction Requests</p>
              <p className="text-xs font-medium text-[#526059] truncate">
                Fix missed punch or timing with HR
              </p>
            </div>
          </div>
          <FiChevronRight size={18} className="text-[#526059] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("profile")}
          className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white p-4 text-left shadow-sm card-lift cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0">
              <FiUser size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">My Profile &amp; Security</p>
              <p className="text-xs text-[#D8F3DC] truncate">
                Edit phone, address &amp; password
              </p>
            </div>
          </div>
          <FiArrowRight size={18} className="text-white shrink-0" />
        </button>
      </div>

      {/* 2 Personal Analytics Charts Row (Own Data Only) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs">
          <div className="mb-5">
            <h3 className="text-base font-extrabold">My Attendance Breakdown ({currentMonth})</h3>
            <p className="text-xs font-medium text-[#526059]">
              Your verified punches vs late arrivals this month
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
            <h3 className="text-base font-extrabold">My Recent Work Hours</h3>
            <p className="text-xs font-medium text-[#526059]">
              Hours logged across your latest 5 attendance days
            </p>
          </div>

          {loading ? (
            <div className="h-52 flex items-center justify-center text-sm text-[#526059] font-medium">
              Loading your attendance hours...
            </div>
          ) : recentWorkDays.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-center rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-4">
              <FiClock size={22} className="text-[#1B4332] mb-2" />
              <p className="text-sm font-bold text-[#11221A]">No Punches Yet</p>
              <p className="text-xs text-[#526059] mt-0.5">
                Clock in today to start tracking your daily work hours.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentWorkDays.map((rec) => {
                const hrs = Number(rec.hoursWorked || 0);
                const widthPct = Math.round((hrs / maxHours) * 100);
                return (
                  <div key={rec.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#11221A]">{rec.date}</span>
                      <span className="text-[#1B4332]">
                        {rec.checkInTime || "—"} – {rec.checkOutTime || "In Progress"} ({hrs}h)
                      </span>
                    </div>
                    <div className="h-5 w-full rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(hrs > 0 ? 10 : 4, widthPct)}%` }}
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
    </div>
  );
}
