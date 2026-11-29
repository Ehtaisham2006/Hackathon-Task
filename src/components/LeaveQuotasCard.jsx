"use client";

import { useState } from "react";
import { FiCalendar } from "react-icons/fi";

const defaultQuotas = [
  { id: "annual", label: "Annual Leave", days: 14 },
  { id: "sick", label: "Sick Leave", days: 8 },
  { id: "casual", label: "Casual Leave", days: 10 },
  { id: "unpaid", label: "Unpaid Leave", days: 0 },
];

export default function LeaveQuotasCard({ readOnly = false }) {
  const [quotas, setQuotas] = useState(defaultQuotas);
  const [savedText, setSavedText] = useState("");

  const handleDaysChange = (id, value) => {
    if (readOnly) return;
    setSavedText("");
    const num = Math.max(0, Number(value) || 0);
    setQuotas(quotas.map((q) => (q.id === id ? { ...q, days: num } : q)));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (readOnly) return;
    setSavedText("Leave types and yearly quotas saved.");
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A]">
      <div className="flex items-center gap-2 mb-1">
        <FiCalendar className="text-[#1B4332]" size={20} />
        <h3 className="text-lg font-extrabold">Leave Types &amp; Yearly Quotas</h3>
      </div>
      <p className="text-sm font-medium text-[#526059] mb-4">
        Set yearly leave allowances per leave category.
      </p>

      {savedText && (
        <div className="mb-4 rounded-xl bg-[#E6F0EB] border border-[#B7D4C5] px-4 py-2 text-sm font-semibold text-[#1B4332]">
          {savedText}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-3">
        {quotas.map((q) => (
          <div
            key={q.id}
            className="flex items-center justify-between gap-4 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] px-4 py-2.5"
          >
            <span className="text-sm font-bold">{q.label}</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                disabled={readOnly}
                value={q.days}
                onChange={(e) => handleDaysChange(q.id, e.target.value)}
                className="w-20 rounded-lg border border-[#CFC6B8] bg-white px-2.5 py-1 text-sm font-bold text-right outline-none focus:border-[#1B4332] disabled:bg-[#EFECE6]"
              />
              <span className="text-xs font-semibold text-[#526059]">days/yr</span>
            </div>
          </div>
        ))}

        {!readOnly && (
          <button
            type="submit"
            className="mt-2 rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer"
          >
            Save Quotas
          </button>
        )}
      </form>
    </div>
  );
}