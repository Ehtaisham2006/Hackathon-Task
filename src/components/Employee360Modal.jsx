"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { FiBriefcase, FiClock, FiMail, FiMapPin, FiPhone, FiUser, FiX } from "react-icons/fi";
import { db } from "@/lib/firebase";
import { getStatusBadgeStyle } from "@/lib/hcmRules";

export default function Employee360Modal({ employee, onClose }) {
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [loadingAtt, setLoadingAtt] = useState(true);

  useEffect(() => {
    if (!employee?.id) return;
    const loadAttendance = async () => {
      try {
        const q = query(
          collection(db, "attendance"),
          where("employeeId", "==", employee.id)
        );
        const snap = await getDocs(q);
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
          .slice(0, 7);
        setRecentAttendance(list);
      } catch (err) {
        console.error("Failed to fetch employee attendance:", err);
      } finally {
        setLoadingAtt(false);
      }
    };
    loadAttendance();
  }, [employee]);

  if (!employee) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#11221A]/45 p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xl max-h-[90vh] overflow-y-auto animate-scale-in">
        <div className="flex items-start justify-between pb-4 mb-4 border-b border-[#EDE6DA]">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-[#1B4332] text-white flex items-center justify-center font-extrabold text-lg">
              {(employee.name || "E")[0].toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-extrabold">{employee.name || "Unnamed"}</h3>
                <span className="text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-[#E6F0EB] text-[#1B4332]">
                  {employee.employeeCode || "EMP"}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#526059] mt-0.5">
                {employee.designation || "—"} • {employee.department || "—"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#FAF7F2] cursor-pointer"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 text-sm">
          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3 flex items-center gap-2.5">
            <FiMail className="text-[#1B4332] shrink-0" size={16} />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#526059]">Email</p>
              <p className="font-bold truncate">{employee.email || "—"}</p>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3 flex items-center gap-2.5">
            <FiPhone className="text-[#1B4332] shrink-0" size={16} />
            <div>
              <p className="text-[11px] font-bold text-[#526059]">Phone</p>
              <p className="font-bold">{employee.phone || "—"}</p>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3 flex items-center gap-2.5">
            <FiBriefcase className="text-[#1B4332] shrink-0" size={16} />
            <div>
              <p className="text-[11px] font-bold text-[#526059]">Joining Date &amp; Role</p>
              <p className="font-bold">
                {employee.joiningDate || "—"} ({(employee.role || "employee").toUpperCase()})
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3 flex items-center gap-2.5">
            <FiUser className="text-[#1B4332] shrink-0" size={16} />
            <div>
              <p className="text-[11px] font-bold text-[#526059]">Basic Salary &amp; Status</p>
              <p className="font-bold">
                PKR {Number(employee.basicSalary || 0).toLocaleString()} • {employee.status || "Active"}
              </p>
            </div>
          </div>

          <div className="sm:col-span-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3 flex items-center gap-2.5">
            <FiMapPin className="text-[#1B4332] shrink-0" size={16} />
            <div>
              <p className="text-[11px] font-bold text-[#526059]">Address</p>
              <p className="font-bold">{employee.address || "Not provided"}</p>
            </div>
          </div>
        </div>

        {/* Recent M4 Attendance Snapshot */}
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <FiClock className="text-[#1B4332]" size={16} />
            <h4 className="text-sm font-extrabold">Recent Attendance (Last 7 Logs)</h4>
          </div>

          {loadingAtt ? (
            <p className="text-xs text-[#526059] font-medium">Loading attendance...</p>
          ) : recentAttendance.length === 0 ? (
            <p className="text-xs text-[#526059] font-medium rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
              No attendance records logged yet.
            </p>
          ) : (
            <div className="space-y-2">
              {recentAttendance.map((rec) => {
                const badge = getStatusBadgeStyle(rec.status);
                return (
                  <div
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] px-3.5 py-2 text-xs font-semibold"
                  >
                    <span className="font-extrabold">{rec.date}</span>
                    <span>
                      In: {rec.checkInTime || "—"} | Out: {rec.checkOutTime || "—"} (
                      {rec.hoursWorked || 0}h)
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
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
