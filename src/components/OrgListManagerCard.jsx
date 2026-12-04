"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { db } from "@/lib/firebase";
import { showErrorAlert } from "@/lib/alerts";

export default function OrgListManagerCard({
  fieldKey,
  title,
  subtitle,
  placeholder,
  initialItems = [],
  readOnly = false,
  isHolidayList = false,
}) {
  const [items, setItems] = useState(initialItems);
  const [inputVal, setInputVal] = useState("");
  const [holidayDate, setHolidayDate] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadList = async () => {
      if (!fieldKey) {
        setLoading(false);
        return;
      }
      try {
        const snap = await getDoc(doc(db, "organization", "config"));
        if (snap.exists() && Array.isArray(snap.data()[fieldKey])) {
          setItems(snap.data()[fieldKey]);
        }
      } catch (err) {
        console.error(`Failed to load ${fieldKey}:`, err);
      } finally {
        setLoading(false);
      }
    };

    loadList();
  }, [fieldKey]);

  const syncToFirestore = async (nextItems) => {
    if (!fieldKey) return;
    try {
      await setDoc(
        doc(db, "organization", "config"),
        {
          [fieldKey]: nextItems,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      await showErrorAlert(
        "Update Failed",
        err.message || `Could not update ${title}.`
      );
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const clean = inputVal.trim();
    if (!clean || readOnly) return;

    const newItem = isHolidayList && holidayDate ? `${holidayDate} - ${clean}` : clean;
    const nextItems = [...items, newItem];
    setItems(nextItems);
    setInputVal("");
    setHolidayDate("");
    await syncToFirestore(nextItems);
  };

  const handleRemove = async (indexToRemove) => {
    if (readOnly) return;

    const nextItems = items.filter((_, idx) => idx !== indexToRemove);
    setItems(nextItems);
    await syncToFirestore(nextItems);
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A] animate-fade-up">
      <h3 className="text-lg font-extrabold">{title}</h3>
      <p className="text-sm font-medium text-[#526059] mt-0.5 mb-4">
        {subtitle}
      </p>

      {!readOnly && (
        <form onSubmit={handleAdd} className="flex flex-wrap gap-2 mb-4">
          {isHolidayList && (
            <input
              type="date"
              required
              value={holidayDate}
              onChange={(e) => setHolidayDate(e.target.value)}
              className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          )}
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-w-[160px] rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-4 py-2 text-sm transition cursor-pointer"
          >
            <FiPlus size={16} />
            Add
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm font-medium text-[#526059]">Loading...</p>
      ) : items.length === 0 ? (
        <p className="text-sm font-medium text-[#526059]">No items added yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => (
            <li
              key={`${item}-${idx}`}
              className="flex items-center justify-between rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] px-3.5 py-2 text-sm font-semibold"
            >
              <span>{typeof item === "string" ? item : `${item.date} - ${item.name}`}</span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  className="text-[#9B1C1C] hover:opacity-80 cursor-pointer"
                  aria-label={`Remove ${item}`}
                >
                  <FiTrash2 size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
