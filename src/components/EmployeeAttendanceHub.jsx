"use client";

import { useEffect, useRef, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import {
  FiCalendar,
  FiCamera,
  FiCheckCircle,
  FiClock,
  FiEdit3,
  FiLogIn,
  FiLogOut,
  FiMapPin,
} from "react-icons/fi";
import { db } from "@/lib/firebase";
import { DEFAULT_ORG_RULES, getLocalDateStr, getStatusBadgeStyle } from "@/lib/hcmRules";
import AttendanceCalendarCard from "@/components/AttendanceCalendarCard";
import AttendanceCorrectionsCard from "@/components/AttendanceCorrectionsCard";

export default function EmployeeAttendanceHub({
  userProfile,
  todayRecord,
  onCheckIn,
  onCheckOut,
  punchBusy = false,
  refreshKey = 0,
  initialSubTab = "ledger",
}) {
  const [subTab, setSubTab] = useState(initialSubTab); // "ledger" | "calendar" | "corrections"
  const [rules, setRules] = useState(DEFAULT_ORG_RULES);
  const [now, setNow] = useState(() => new Date());

  // Optional camera + GPS check-in
  const [useGeoCamera, setUseGeoCamera] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Personal ledger state
  const [selectedMonth, setSelectedMonth] = useState(() => getLocalDateStr().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState("All");
  const [myRecords, setMyRecords] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  const uid = userProfile?.id;
  const todayStr = getLocalDateStr();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!uid) return;
    const loadPersonalData = async () => {
      try {
        const [cfgSnap, attSnap] = await Promise.all([
          getDoc(doc(db, "organization", "config")),
          getDocs(query(collection(db, "attendance"), where("employeeId", "==", uid))),
        ]);

        if (cfgSnap.exists() && cfgSnap.data().rules) {
          setRules((prev) => ({ ...prev, ...cfgSnap.data().rules }));
        }

        const list = attSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        setMyRecords(list);
      } catch (err) {
        console.error("Failed to load employee attendance:", err);
      } finally {
        setLoadingLogs(false);
      }
    };

    loadPersonalData();
  }, [uid, refreshKey]);

  useEffect(() => {
    const toggleCamera = async () => {
      if (!useGeoCamera) {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        setCameraReady(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraReady(true);
      } catch {
        setUseGeoCamera(false);
      }
    };
    toggleCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [useGeoCamera]);

  const timeFormatted = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const dateFormatted = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const isCheckedIn = Boolean(todayRecord?.checkInTime);
  const isCompleted = Boolean(todayRecord?.checkOutTime);

  const filteredLogs = myRecords.filter((rec) => {
    const matchMonth = (rec.date || "").startsWith(selectedMonth);
    const effectiveStatus =
      !rec.checkOutTime && rec.date < todayStr ? "missing_checkout" : rec.status;
    const matchStatus = statusFilter === "All" || effectiveStatus === statusFilter;
    return matchMonth && matchStatus;
  });

  const handlePunchInClick = async () => {
    const ok = await onCheckIn({ useGeoCamera, cameraReady });
    if (ok) setUseGeoCamera(false);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center">
              <FiClock size={19} />
            </div>
            <h2 className="text-2xl font-extrabold text-[#11221A]">
              Attendance &amp; Shift Management
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#526059] mt-1">
            Daily web punches, grace period monitoring, and attendance corrections
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("ledger")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
              subTab === "ledger"
                ? "bg-[#1B4332] text-white border-[#1B4332]"
                : "bg-[#FFFDF9] border-[#DFD7CA] text-[#11221A] hover:bg-[#FAF7F2]"
            }`}
          >
            <FiClock size={14} /> Attendance Ledger
          </button>
          <button
            type="button"
            onClick={() => setSubTab("calendar")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
              subTab === "calendar"
                ? "bg-[#1B4332] text-white border-[#1B4332]"
                : "bg-[#FFFDF9] border-[#DFD7CA] text-[#11221A] hover:bg-[#FAF7F2]"
            }`}
          >
            <FiCalendar size={14} /> Monthly Calendar
          </button>
          <button
            type="button"
            onClick={() => setSubTab("corrections")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
              subTab === "corrections"
                ? "bg-[#1B4332] text-white border-[#1B4332]"
                : "bg-[#FFFDF9] border-[#DFD7CA] text-[#11221A] hover:bg-[#FAF7F2]"
            }`}
          >
            <FiEdit3 size={14} /> Request Correction
          </button>
        </div>
      </div>

      {/* Top Split Row: Shift Terminal + Daily Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#1B4332] via-[#23533D] to-[#2D6A4F] text-[#FFFDF9] p-6 shadow-md flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#D8F3DC]">
                Shift Terminal
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B7E4C7] animate-pulse" />
                Live Clock
              </span>
            </div>

            <p className="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight mt-4">
              {timeFormatted}
            </p>
            <p className="text-xs font-semibold text-[#D8F3DC] mt-1">{dateFormatted}</p>
          </div>

          <div className="pt-4 border-t border-white/15 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#D8F3DC]">Standard Shift:</span>
              <span className="font-extrabold">{rules.officeStart || "09:00"} - 18:00</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#D8F3DC]">Grace Cutoff:</span>
              <span className="font-extrabold">
                {rules.officeStart || "09:00"} + {rules.graceMinutes ?? 15}m
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#11221A]">
                Daily Attendance Status
              </h3>
              <p className="text-xs font-semibold text-[#526059] mt-0.5">
                Staff: <span className="text-[#11221A]">{userProfile?.name || "Employee"}</span>
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                isCompleted
                  ? "bg-[#E6F0EB] text-[#1B4332]"
                  : isCheckedIn
                  ? "bg-[#FEF3C7] text-[#92400E]"
                  : "bg-[#FAF7F2] border border-[#DFD7CA] text-[#526059]"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {isCompleted
                ? "Shift Completed"
                : isCheckedIn
                ? `Checked In (${todayRecord.status === "late" ? "Late" : "On Time"})`
                : "Not Checked In"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
              <p className="text-[11px] font-bold text-[#526059]">Check-In Time</p>
              <p className="text-lg font-extrabold text-[#11221A] mt-1 tabular-nums">
                {todayRecord?.checkInTime || "--:--"}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
              <p className="text-[11px] font-bold text-[#526059]">Check-Out Time</p>
              <p className="text-lg font-extrabold text-[#11221A] mt-1 tabular-nums">
                {todayRecord?.checkOutTime || "--:--"}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
              <p className="text-[11px] font-bold text-[#526059]">Work Duration</p>
              <p className="text-lg font-extrabold text-[#1B4332] mt-1 tabular-nums">
                {todayRecord?.hoursWorked ? `${todayRecord.hoursWorked} hrs` : "0.0 hrs"}
              </p>
            </div>
          </div>

          {!isCheckedIn && useGeoCamera && (
            <div className="rounded-2xl border border-[#CFC6B8] bg-[#FAF7F2] p-3 flex flex-col sm:flex-row items-center gap-3 animate-scale-in">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-32 h-22 rounded-xl bg-[#11221A] object-cover shrink-0"
              />
              <div className="text-xs text-[#526059] space-y-0.5">
                <p className="font-extrabold text-[#11221A] flex items-center gap-1">
                  <FiMapPin className="text-[#1B4332]" /> Geofence Active ({rules.officeRadiusMeters}m)
                </p>
                <p>Verifies webcam presence &amp; GPS coordinates before punching in.</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {!isCheckedIn ? (
              <>
                <button
                  type="button"
                  disabled={punchBusy}
                  onClick={handlePunchInClick}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] hover:opacity-95 text-white font-bold px-5 py-2.5 text-sm shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  <FiLogIn size={16} />
                  <span>{punchBusy ? "Punching In..." : "Punch In Now"}</span>
                </button>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#526059] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useGeoCamera}
                    onChange={(e) => setUseGeoCamera(e.target.checked)}
                    className="accent-[#1B4332] h-4 w-4"
                  />
                  <FiCamera size={14} className="text-[#1B4332]" />
                  <span>Camera + GPS Geofence</span>
                </label>
              </>
            ) : !isCompleted ? (
              <button
                type="button"
                disabled={punchBusy}
                onClick={onCheckOut}
                className="inline-flex items-center gap-2 rounded-xl bg-[#9B1C1C] hover:opacity-90 text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
              >
                <FiLogOut size={16} />
                <span>{punchBusy ? "Punching Out..." : "Punch Out Now"}</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#E6F0EB] text-[#1B4332] font-bold px-4 py-2 text-sm">
                <FiCheckCircle size={16} />
                <span>Attendance completed for today</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sub-view Content */}
      {subTab === "ledger" && (
        <div className="rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-lg font-extrabold text-[#11221A]">Attendance Ledger</h3>
              <p className="text-xs font-medium text-[#526059]">
                Complete record of your web punches and verified hours
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold outline-none focus:border-[#1B4332]"
              >
                <option value="All">All Statuses</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
                <option value="missing_checkout">Missing Checkout</option>
              </select>

              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>

          {loadingLogs ? (
            <p className="text-sm text-[#526059] font-medium py-8 text-center">
              Loading your attendance records...
            </p>
          ) : filteredLogs.length === 0 ? (
            <div className="rounded-2xl border border-[#EDE6DA] bg-[#FAF7F2] py-12 px-4 text-center">
              <div className="h-11 w-11 rounded-2xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center mx-auto mb-3">
                <FiClock size={20} />
              </div>
              <p className="text-sm font-extrabold text-[#11221A]">No Attendance Logs Found</p>
              <p className="text-xs font-medium text-[#526059] mt-1">
                No punch records found for {selectedMonth}.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#DFD7CA] text-xs font-extrabold uppercase text-[#526059]">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Check-In</th>
                    <th className="py-2.5 pr-4">Check-Out</th>
                    <th className="py-2.5 pr-4">Hours</th>
                    <th className="py-2.5 pr-4">Source</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE6DA]">
                  {filteredLogs.map((rec) => {
                    const effectiveStatus =
                      !rec.checkOutTime && rec.date < todayStr
                        ? "missing_checkout"
                        : rec.status;
                    const badge = getStatusBadgeStyle(effectiveStatus);
                    return (
                      <tr key={rec.id} className="hover:bg-[#FAF7F2] transition-colors">
                        <td className="py-3 pr-4 font-bold">{rec.date}</td>
                        <td className="py-3 pr-4 font-semibold tabular-nums">{rec.checkInTime || "—"}</td>
                        <td className="py-3 pr-4 font-semibold tabular-nums">{rec.checkOutTime || "—"}</td>
                        <td className="py-3 pr-4 font-bold tabular-nums">{rec.hoursWorked || 0}h</td>
                        <td className="py-3 pr-4 text-xs uppercase font-bold text-[#526059]">
                          {rec.source || "web"}
                        </td>
                        <td className="py-3">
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
      )}

      {subTab === "calendar" && (
        <AttendanceCalendarCard employeeId={uid} refreshKey={refreshKey} />
      )}

      {subTab === "corrections" && (
        <AttendanceCorrectionsCard mode="employee" userProfile={userProfile} />
      )}
    </div>
  );
}
