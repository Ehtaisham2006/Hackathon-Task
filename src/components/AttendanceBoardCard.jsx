"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { FiClipboard, FiSearch } from "react-icons/fi";
import { db } from "@/lib/firebase";
import { getLocalDateStr, getStatusBadgeStyle } from "@/lib/hcmRules";

export default function AttendanceBoardCard({ refreshKey = 0 }) {
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateStr());
  const [employees, setEmployees] = useState([]);
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [deptFilter, setDeptFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBoard = async () => {
      try {
        const [usersSnap, attSnap] = await Promise.all([
          getDocs(collection(db, "users")),
          getDocs(query(collection(db, "attendance"), where("date", "==", selectedDate))),
        ]);

        const staff = usersSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((u) => u.isActive !== false && u.role !== "admin");
        const att = attSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        setEmployees(staff);
        setAttendanceRows(att);
      } catch (err) {
        console.error("Failed to load daily attendance board:", err);
      } finally {
        setLoading(false);
      }
    };

    loadBoard();
  }, [selectedDate, refreshKey]);

  const todayStr = getLocalDateStr();
  const attMap = new Map(attendanceRows.map((a) => [a.employeeId, a]));

  const departments = Array.from(
    new Set(employees.map((e) => e.department).filter(Boolean))
  );

  const combinedRows = employees
    .map((emp) => {
      const rec = attMap.get(emp.id);
      let status = rec?.status || "absent";
      if (rec && !rec.checkOutTime && selectedDate < todayStr) {
        status = "missing_checkout";
      }
      return {
        ...emp,
        checkInTime: rec?.checkInTime || "—",
        checkOutTime: rec?.checkOutTime || "—",
        hoursWorked: rec?.hoursWorked || 0,
        source: rec?.source || "—",
        status,
      };
    })
    .filter((row) => {
      const q = search.toLowerCase();
      const matchText =
        (row.name || "").toLowerCase().includes(q) ||
        (row.employeeCode || "").toLowerCase().includes(q) ||
        (row.email || "").toLowerCase().includes(q);
      const matchDept = deptFilter === "All" || row.department === deptFilter;
      return matchText && matchDept;
    });

  const presentCount = combinedRows.filter((r) => r.status === "present").length;
  const lateCount = combinedRows.filter((r) => r.status === "late").length;
  const halfCount = combinedRows.filter((r) => r.status === "half_day").length;
  const absentCount = combinedRows.filter((r) => r.status === "absent").length;

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A] animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <FiClipboard className="text-[#1B4332]" size={20} />
            <h2 className="text-lg font-extrabold">Daily Attendance Board</h2>
          </div>
          <p className="text-sm font-medium text-[#526059]">
            Company-wide attendance status for {selectedDate}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-1.5 text-sm font-bold outline-none focus:border-[#1B4332]"
          />
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-1.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <div className="relative">
            <FiSearch size={14} className="absolute left-3 top-2.5 text-[#6E7C74]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search staff..."
              className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-8 pr-3 py-1.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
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
          <p className="text-[11px] font-bold uppercase">Half Day</p>
          <p className="text-xl font-extrabold">{halfCount}</p>
        </div>
        <div className="rounded-xl bg-[#FCE8E6] p-3 text-[#9B1C1C]">
          <p className="text-[11px] font-bold uppercase">Absent / No Log</p>
          <p className="text-xl font-extrabold">{absentCount}</p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#526059] font-medium">Loading attendance board...</p>
      ) : combinedRows.length === 0 ? (
        <p className="text-sm text-[#526059] font-medium">No employees found for this filter.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DFD7CA] text-xs font-extrabold uppercase text-[#526059]">
                <th className="py-2.5 pr-4">Employee</th>
                <th className="py-2.5 pr-4">Department</th>
                <th className="py-2.5 pr-4">Check-In</th>
                <th className="py-2.5 pr-4">Check-Out</th>
                <th className="py-2.5 pr-4">Hours</th>
                <th className="py-2.5 pr-4">Source</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE6DA]">
              {combinedRows.map((row) => {
                const badge = getStatusBadgeStyle(row.status);
                return (
                  <tr key={row.id} className="hover:bg-[#FAF7F2]">
                    <td className="py-2.5 pr-4">
                      <p className="font-bold">{row.name || "Unnamed"}</p>
                      <p className="text-xs text-[#526059]">{row.employeeCode || row.email}</p>
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">{row.department || "—"}</td>
                    <td className="py-2.5 pr-4 font-semibold">{row.checkInTime}</td>
                    <td className="py-2.5 pr-4 font-semibold">{row.checkOutTime}</td>
                    <td className="py-2.5 pr-4 font-semibold">{row.hoursWorked}h</td>
                    <td className="py-2.5 pr-4 text-xs uppercase font-bold text-[#526059]">
                      {row.source}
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
    </div>
  );
}
