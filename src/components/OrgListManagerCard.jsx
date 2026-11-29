"use client";

import { useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";

export default function OrgListManagerCard({
  title,
  subtitle,
  placeholder,
  initialItems = [],
  readOnly = false,
}) {
  const [items, setItems] = useState(initialItems);
  const [inputVal, setInputVal] = useState("");

  const handleAdd = (e) => {
    e.preventDefault();
    const clean = inputVal.trim();
    if (!clean || readOnly) return;
    setItems([...items, clean]);
    setInputVal("");
  };

  const handleRemove = (indexToRemove) => {
    if (readOnly) return;
    setItems(items.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A]">
      <h3 className="text-lg font-extrabold">{title}</h3>
      <p className="text-sm font-medium text-[#526059] mt-0.5 mb-4">{subtitle}</p>

      {!readOnly && (
        <form onSubmit={handleAdd} className="flex gap-2 mb-4">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={placeholder}
            className="flex-1 rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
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

      {items.length === 0 ? (
        <p className="text-sm font-medium text-[#526059]">No items added yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => (
            <li
              key={`${item}-${idx}`}
              className="flex items-center justify-between rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] px-3.5 py-2 text-sm font-semibold"
            >
              <span>{item}</span>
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