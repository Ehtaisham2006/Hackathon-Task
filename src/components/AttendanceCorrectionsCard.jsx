"use client";

import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { FiCheck, FiEdit3, FiSend, FiX } from "react-icons/fi";
import { db } from "@/lib/firebase";
import {
  calculateHoursWorked,
  DEFAULT_ORG_RULES,
  evaluateFullDayStatus,
  getLocalDateStr,
} from "@/lib/hcmRules";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function AttendanceCorrectionsCard({
  mode = "employee", // "employee" | "hr" | "admin"
  userProfile,
  onApproved,
}) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    date: getLocalDateStr(),
    requestedCheckIn: "09:00",
    requestedCheckOut: "17:00",
    reason: "",
  });

  useEffect(() => {
    const loadRequests = async () => {
      try {
        const colRef = collection(db, "attendanceCorrections");
        const q =
          mode === "employee" && userProfile?.id
            ? query(colRef, where("employeeId", "==", userProfile.id))
            : colRef;
        const snap = await getDocs(q);
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        setRequests(list);
      } catch (err) {
        console.error("Failed to load correction requests:", err);
      } finally {
        setLoading(false);
      }
    };

    if (mode !== "employee" || userProfile?.id) {
      loadRequests();
    }
  }, [mode, userProfile?.id]);

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!userProfile?.id) return;

    if (!form.reason.trim()) {
      await showErrorAlert("Reason Required", "Please provide a reason for the correction.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        employeeId: userProfile.id,
        employeeName: userProfile.name || userProfile.email,
        employeeCode: userProfile.employeeCode || "",
        department: userProfile.department || "Unassigned",
        date: form.date,
        requestedCheckIn: form.requestedCheckIn,
        requestedCheckOut: form.requestedCheckOut,
        reason: form.reason.trim(),
        status: "Pending",
        reviewComment: "",
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, "attendanceCorrections"), payload);
      setRequests((prev) => [{ id: docRef.id, ...payload }, ...prev]);
      setForm({ ...form, reason: "" });
      await showSuccessAlert("Request Sent", "Attendance correction submitted to HR.");
    } catch (err) {
      await showErrorAlert("Submit Failed", err.message || "Could not submit correction.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (reqItem, decision) => {
    try {
      const comment =
        decision === "Approved"
          ? "Verified & approved by HR"
          : "Rejected by HR";

      await updateDoc(doc(db, "attendanceCorrections", reqItem.id), {
        status: decision,
        reviewComment: comment,
        reviewedBy: userProfile?.name || "HR",
        reviewedAt: serverTimestamp(),
      });

      if (decision === "Approved") {
        const configSnap = await getDoc(doc(db, "organization", "config"));
        const rules = configSnap.exists() && configSnap.data().rules
          ? { ...DEFAULT_ORG_RULES, ...configSnap.data().rules }
          : DEFAULT_ORG_RULES;

        const hours = calculateHoursWorked(
          reqItem.requestedCheckIn,
          reqItem.requestedCheckOut
        );
        const finalStatus = evaluateFullDayStatus(
          reqItem.requestedCheckIn,
          reqItem.requestedCheckOut,
          rules
        );

        await setDoc(
          doc(db, "attendance", `${reqItem.employeeId}_${reqItem.date}`),
          {
            employeeId: reqItem.employeeId,
            employeeName: reqItem.employeeName,
            employeeCode: reqItem.employeeCode || "",
            department: reqItem.department || "Unassigned",
            date: reqItem.date,
            checkInTime: reqItem.requestedCheckIn,
            checkOutTime: reqItem.requestedCheckOut,
            hoursWorked: hours,
            status: finalStatus,
            source: "correction",
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      setRequests((prev) =>
        prev.map((item) =>
          item.id === reqItem.id
            ? { ...item, status: decision, reviewComment: comment }
            : item
        )
      );

      if (onApproved) onApproved();
      await showSuccessAlert(
        `Request ${decision}`,
        decision === "Approved"
          ? "Attendance record has been updated."
          : "Correction request was rejected."
      );
    } catch (err) {
      await showErrorAlert("Action Failed", err.message || "Could not update request.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Request Form for Employee */}
      {mode === "employee" && (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <FiEdit3 className="text-[#1B4332]" size={19} />
            <h2 className="text-lg font-extrabold">Request Attendance Correction</h2>
          </div>
          <p className="text-sm font-medium text-[#526059] mb-4">
            Missed a check-out or had a location issue? Submit a correction request for HR approval.
          </p>

          <form onSubmit={handleSubmitRequest} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-extrabold mb-1">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">Check-In Time *</label>
              <input
                type="time"
                required
                value={form.requestedCheckIn}
                onChange={(e) => setForm({ ...form, requestedCheckIn: e.target.value })}
                className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">Check-Out Time *</label>
              <input
                type="time"
                required
                value={form.requestedCheckOut}
                onChange={(e) => setForm({ ...form, requestedCheckOut: e.target.value })}
                className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">Reason *</label>
              <input
                type="text"
                required
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="e.g. Forgot to check out"
                className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
              />
            </div>

            <div className="sm:col-span-4">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
              >
                <FiSend size={15} />
                {submitting ? "Submitting..." : "Submit Correction Request"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Requests Table */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm">
        <h3 className="text-lg font-extrabold mb-1">
          {mode === "employee"
            ? "My Correction Requests"
            : "Attendance Correction Requests"}
        </h3>
        <p className="text-sm font-medium text-[#526059] mb-4">
          {mode === "hr"
            ? "Approve or reject employee attendance corrections."
            : mode === "admin"
            ? "Company-wide attendance correction requests (view only)."
            : "Track approval status of your correction requests."}
        </p>

        {loading ? (
          <p className="text-sm text-[#526059] font-medium">Loading requests...</p>
        ) : requests.length === 0 ? (
          <p className="text-sm text-[#526059] font-medium">No correction requests found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DFD7CA] text-xs font-extrabold uppercase text-[#526059]">
                  {mode !== "employee" && <th className="py-2.5 pr-4">Employee</th>}
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Requested Times</th>
                  <th className="py-2.5 pr-4">Reason</th>
                  <th className="py-2.5 pr-4">Status</th>
                  {mode === "hr" && <th className="py-2.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE6DA]">
                {requests.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF7F2]">
                    {mode !== "employee" && (
                      <td className="py-3 pr-4">
                        <p className="font-bold">{item.employeeName}</p>
                        <p className="text-xs text-[#526059]">{item.department}</p>
                      </td>
                    )}
                    <td className="py-3 pr-4 font-bold">{item.date}</td>
                    <td className="py-3 pr-4 font-semibold">
                      {item.requestedCheckIn} → {item.requestedCheckOut}
                    </td>
                    <td className="py-3 pr-4 text-[#526059] font-medium">{item.reason}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          item.status === "Approved"
                            ? "bg-[#E6F0EB] text-[#1B4332]"
                            : item.status === "Rejected"
                            ? "bg-[#FCE8E6] text-[#9B1C1C]"
                            : "bg-[#FEF3C7] text-[#92400E]"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    {mode === "hr" && (
                      <td className="py-3 text-right">
                        {item.status === "Pending" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDecision(item, "Approved")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1B4332] text-white px-2.5 py-1 text-xs font-bold cursor-pointer"
                            >
                              <FiCheck size={13} /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecision(item, "Rejected")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#FCE8E6] text-[#9B1C1C] px-2.5 py-1 text-xs font-bold cursor-pointer"
                            >
                              <FiX size={13} /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#526059] font-semibold">Reviewed</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
