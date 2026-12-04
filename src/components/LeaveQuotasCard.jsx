"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { FiCalendar } from "react-icons/fi";
import { db } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function LeaveQuotasCard({ readOnly = false }) {
  const [quotas, setQuotas] = useState({
    annual: 14,
    sick: 8,
    casual: 10,
    unpaid: 0,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadQuotas = async () => {
      try {
        const snap = await getDoc(doc(db, "organization", "config"));
        if (snap.exists() && snap.data().quotas) {
          setQuotas((prev) => ({ ...prev, ...snap.data().quotas }));
        }
      } catch (err) {
        console.error("Failed to load leave quotas:", err);
      } finally {
        setLoading(false);
      }
    };

    loadQuotas();
  }, []);

  const handleChange = (key, val) => {
    if (readOnly) return;
    setQuotas({ ...quotas, [key]: Number(val) });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (readOnly) return;
    setSaving(true);

    try {
      await setDoc(
        doc(db, "organization", "config"),
        {
          quotas,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await showSuccessAlert(
        "Quotas Saved",
        "Yearly leave allowances updated in database."
      );
    } catch (err) {
      await showErrorAlert(
        "Save Failed",
        err.message || "Could not save leave quotas."
      );
    } finally {
      setSaving(false);
    }
  };

  const rows = [
    { key: "annual", label: "Annual Leave" },
    { key: "sick", label: "Sick Leave" },
    { key: "casual", label: "Casual Leave" },
    { key: "unpaid", label: "Unpaid Leave" },
  ];

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A] animate-fade-up">
      <div className="flex items-center gap-2 mb-1">
        <FiCalendar className="text-[#1B4332]" size={20} />
        <h3 className="text-lg font-extrabold">
          Leave Types &amp; Yearly Quotas
        </h3>
      </div>
      <p className="text-sm font-medium text-[#526059] mb-4">
        {readOnly
          ? "Configured yearly leave allowances per leave category (view only)."
          : "Set yearly leave allowances per leave category."}
      </p>

      {loading ? (
        <p className="text-sm font-medium text-[#526059]">Loading quotas...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-3">
          {rows.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] px-4 py-2.5"
            >
              <span className="text-sm font-bold">{item.label}</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  disabled={readOnly}
                  value={quotas[item.key]}
                  onChange={(e) => handleChange(item.key, e.target.value)}
                  className="w-20 rounded-lg border border-[#CFC6B8] bg-white px-2.5 py-1 text-sm font-bold text-center outline-none focus:border-[#1B4332] disabled:bg-[#F2ECE1]"
                />
                <span className="text-xs font-semibold text-[#526059]">
                  days/yr
                </span>
              </div>
            </div>
          ))}

          {!readOnly && (
            <button
              type="submit"
              disabled={saving}
              className="mt-2 rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Quotas"}
            </button>
          )}
        </form>
      )}
    </div>
  );
}