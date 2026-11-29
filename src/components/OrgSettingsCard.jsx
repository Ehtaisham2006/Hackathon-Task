"use client";

import { useState } from "react";
import { FiSettings } from "react-icons/fi";

export default function OrgSettingsCard() {
  const [settings, setSettings] = useState({
    companyName: "",
    officeStart: "09:00",
    graceMinutes: 15,
    halfDayHours: 5,
    weekend: "Sat-Sun",
    officeRadiusMeters: 150,
  });
  const [savedMsg, setSavedMsg] = useState("");

  const handleChange = (e) => {
    setSavedMsg("");
    setSettings({ ...settings, [e.target.name]: e.target.value });
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSavedMsg("Organization settings updated locally.");
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A]">
      <div className="flex items-center gap-2 mb-1">
        <FiSettings className="text-[#1B4332]" size={20} />
        <h2 className="text-lg font-extrabold">Company &amp; Attendance Rules</h2>
      </div>
      <p className="text-sm font-medium text-[#526059] mb-4">
        Configure office timings, grace period, weekend, and radius.
      </p>

      {savedMsg && (
        <div className="mb-4 rounded-xl bg-[#E6F0EB] border border-[#B7D4C5] px-4 py-2 text-sm font-semibold text-[#1B4332]">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold mb-1">Company Name</label>
          <input
            type="text"
            name="companyName"
            value={settings.companyName}
            onChange={handleChange}
            placeholder="My Company"
            className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold mb-1">Office Start Time</label>
          <input
            type="time"
            name="officeStart"
            value={settings.officeStart}
            onChange={handleChange}
            className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold mb-1">Grace Time (mins)</label>
          <input
            type="number"
            name="graceMinutes"
            min={0}
            value={settings.graceMinutes}
            onChange={handleChange}
            className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold mb-1">Half-Day Under (hours)</label>
          <input
            type="number"
            name="halfDayHours"
            min={1}
            value={settings.halfDayHours}
            onChange={handleChange}
            className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold mb-1">Weekend</label>
          <input
            type="text"
            name="weekend"
            value={settings.weekend}
            onChange={handleChange}
            className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold mb-1">Office Radius (meters)</label>
          <input
            type="number"
            name="officeRadiusMeters"
            min={10}
            value={settings.officeRadiusMeters}
            onChange={handleChange}
            className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}