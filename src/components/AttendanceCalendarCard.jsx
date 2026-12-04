"use client";

import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { FiCalendar } from "react-icons/fi";
import { db } from "@/lib/firebase";
import {
  DEFAULT_ORG_RULES,
  getLocalDateStr,
  getStatusBadgeStyle,
  isHolidayDate,
  isWeekendDay,
} from "@/lib/hcmRules";

export default function AttendanceCalendarCard({ employeeId, refreshKey = 0 }) {
  const [month, setMonth] = useState(() => getLocalDateStr().slice(0, 7)); // YYYY-MM
  const [records, setRecords] = useState([]);
  const [rules, setRules] = useState(DEFAULT_ORG_RULES);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!employeeId) return;
    const loadMonth = async () => {
      try {
        const [attSnap, configSnap] = await Promise.all([
          getDocs(query(collection(db, "attendance"), where("employeeId", "==", employeeId))),
          getDoc(doc(db, "organization", "config")),
        ]);

        const allDocs = attSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setRecords(allDocs);

        if (configSnap.exists()) {
          const cfg = configSnap.data();
          if (cfg.rules) setRules((prev) => ({ ...prev, ...cfg.rules }));
          if (Array.isArray(cfg.holidays)) setHolidays(cfg.holidays);
        }
      } catch (err) {
        console.error("Calendar load failed:", err);
      } finally {
        setLoading(false);
      }
    };

    loadMonth();
  }, [employeeId, refreshKey]);

  const monthRecords = records
    .filter((r) => (r.date || "").startsWith(month))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  const recordMap = new Map(monthRecords.map((r) => [r.date, r]));

  const [yearNum, monthNum] = month.split("-").map(Number);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  const todayStr = getLocalDateStr();

  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const dateStr = `${month}-${String(dayNum).padStart(2, "0")}`;
    const rec = recordMap.get(dateStr);
    const weekend = isWeekendDay(dateStr, rules.weekend);
    const holiday = isHolidayDate(dateStr, holidays);

    let status = rec?.status || null;
    if (rec && !rec.checkOutTime && dateStr < todayStr) {
      status = "missing_checkout";
    } else if (!rec && !weekend && !holiday && dateStr < todayStr) {
      status = "absent";
    }

    return { dayNum, dateStr, rec, weekend, holiday, status };
  });

  const presentCount = monthRecords.filter((r) => r.status === "present").length;
  const lateCount = monthRecords.filter((r) => r.status === "late").length;
  const halfDayCount = monthRecords.filter((r) => r.status === "half_day").length;
  const totalHours = monthRecords
    .reduce((sum, r) => sum + Number(r.hoursWorked || 0), 0)
    .toFixed(1);

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A] animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <FiCalendar className="text-[#1B4332]" size={20} />
            <h2 className="text-lg font-extrabold">My Attendance Calendar</h2>
          </div>
          <p className="text-sm font-medium text-[#526059]">
            Monthly status overview and daily check-in/out log
          </p>
        </div>

        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-1.5 text-sm font-bold outline-none focus:border-[#1B4332]"
        />
      </div>

      {/* Month Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className="rounded-xl bg-[#E6F0EB] p-3 text-[#1B4332]">
          <p className="text-[11px] font-bold uppercase">Present</p>
          <p className="text-xl font-extrabold">{presentCount}</p>
        </div>
        <div className="rounded-xl bg-[#FEF3C7] p-3 text-[#92400E]">
          <p className="text-[11px] font-bold uppercase">Late</p>
          <p className="text-xl font-extrabold">{lateCount}</p>
        </div>
        <div className="rounded-xl bg-[#E0F2FE] p-3 text-[#075985]">
          <p className="text-[11px] font-bold uppercase">Half Days</p>
          <p className="text-xl font-extrabold">{halfDayCount}</p>
        </div>
        <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
          <p className="text-[11px] font-bold uppercase text-[#526059]">Hours Worked</p>
          <p className="text-xl font-extrabold">{totalHours}h</p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#526059] font-medium">Loading calendar...</p>
      ) : (
        <>
          {/* Day Tiles */}
          <div className="grid grid-cols-5 sm:grid-cols-7 gap-2 mb-6">
            {calendarDays.map((day) => {
              const badge = day.status ? getStatusBadgeStyle(day.status) : null;
              return (
                <div
                  key={day.dateStr}
                  className={`rounded-xl border p-2 text-center text-xs ${
                    day.dateStr === todayStr
                      ? "border-[#1B4332] ring-1 ring-[#1B4332] bg-[#FFFDF9]"
                      : "border-[#E6DFD3] bg-[#FAF7F2]"
                  }`}
                >
                  <p className="font-extrabold text-[#11221A]">{day.dayNum}</p>
                  {day.holiday ? (
                    <span className="mt-1 inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E6F0EB] text-[#1B4332]">
                      Holiday
                    </span>
                  ) : day.weekend ? (
                    <span className="mt-1 inline-block text-[10px] font-bold text-[#6E7C74]">
                      Off
                    </span>
                  ) : badge ? (
                    <span
                      className={`mt-1 inline-block text-[10px] font-bold px-1.5 py-0.5 rounded ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  ) : (
                    <span className="mt-1 inline-block text-[10px] text-[#6E7C74]">—</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Monthly Table */}
          {monthRecords.length === 0 ? (
            <p className="text-sm text-[#526059] font-medium">
              No attendance logs recorded for {month}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#DFD7CA] text-xs font-extrabold uppercase text-[#526059]">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Check-In</th>
                    <th className="py-2 pr-4">Check-Out</th>
                    <th className="py-2 pr-4">Hours</th>
                    <th className="py-2 pr-4">Source</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE6DA]">
                  {monthRecords.map((rec) => {
                    const effectiveStatus =
                      !rec.checkOutTime && rec.date < todayStr
                        ? "missing_checkout"
                        : rec.status;
                    const badge = getStatusBadgeStyle(effectiveStatus);
                    return (
                      <tr key={rec.id} className="hover:bg-[#FAF7F2]">
                        <td className="py-2.5 pr-4 font-bold">{rec.date}</td>
                        <td className="py-2.5 pr-4 font-semibold">{rec.checkInTime || "—"}</td>
                        <td className="py-2.5 pr-4 font-semibold">{rec.checkOutTime || "—"}</td>
                        <td className="py-2.5 pr-4 font-semibold">{rec.hoursWorked || 0}h</td>
                        <td className="py-2.5 pr-4 text-xs uppercase font-bold text-[#526059]">
                          {rec.source || "web"}
                        </td>
                        <td className="py-2.5">
                          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
