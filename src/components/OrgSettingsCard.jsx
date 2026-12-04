"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { FiMapPin, FiSettings } from "react-icons/fi";
import { db } from "@/lib/firebase";
import { DEFAULT_ORG_RULES } from "@/lib/hcmRules";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function OrgSettingsCard({ readOnly = false }) {
  const [settings, setSettings] = useState(DEFAULT_ORG_RULES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const snap = await getDoc(doc(db, "organization", "config"));
        if (snap.exists() && snap.data().rules) {
          setSettings((prev) => ({ ...prev, ...snap.data().rules }));
        }
      } catch (err) {
        console.error("Failed to load org settings:", err);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  const handleChange = (e) => {
    if (readOnly) return;
    const { name, value, type } = e.target;
    setSettings({
      ...settings,
      [name]: type === "number" ? Number(value) : value,
    });
  };

  const handleUseCurrentLocation = () => {
    if (readOnly || !navigator.geolocation) {
      showErrorAlert("Not Supported", "Geolocation is not available in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSettings((prev) => ({
          ...prev,
          officeLat: Number(pos.coords.latitude.toFixed(6)),
          officeLng: Number(pos.coords.longitude.toFixed(6)),
        }));
      },
      (err) => {
        showErrorAlert("Location Error", err.message || "Could not get current location.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (readOnly) return;
    setSaving(true);

    try {
      await setDoc(
        doc(db, "organization", "config"),
        {
          setupCompleted: true,
          rules: settings,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await showSuccessAlert(
        "Settings Saved",
        "Company, attendance rules, and office location updated."
      );
    } catch (err) {
      await showErrorAlert(
        "Save Failed",
        err.message || "Could not save organization settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A] animate-fade-up">
      <div className="flex items-center gap-2 mb-1">
        <FiSettings className="text-[#1B4332]" size={20} />
        <h2 className="text-lg font-extrabold">Company &amp; Attendance Rules</h2>
      </div>
      <p className="text-sm font-medium text-[#526059] mb-4">
        {readOnly
          ? "Configured office timings, grace period, weekend, and geofence location (view only)."
          : "Configure office timings, grace period, weekend, and office geofence location."}
      </p>

      {loading ? (
        <p className="text-sm font-medium text-[#526059]">Loading rules...</p>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-bold mb-1">Company Name</label>
            <input
              type="text"
              name="companyName"
              disabled={readOnly}
              value={settings.companyName}
              onChange={handleChange}
              placeholder="HCM Lite"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332] disabled:opacity-75"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Office Start Time</label>
            <input
              type="time"
              name="officeStart"
              disabled={readOnly}
              value={settings.officeStart}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332] disabled:opacity-75"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Grace Time (mins)</label>
            <input
              type="number"
              name="graceMinutes"
              min={0}
              disabled={readOnly}
              value={settings.graceMinutes}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332] disabled:opacity-75"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Half-Day Under (hours)</label>
            <input
              type="number"
              name="halfDayHours"
              min={1}
              max={12}
              disabled={readOnly}
              value={settings.halfDayHours}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332] disabled:opacity-75"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Weekend Days</label>
            <select
              name="weekend"
              disabled={readOnly}
              value={settings.weekend}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332] disabled:opacity-75"
            >
              <option value="Sat-Sun">Sat-Sun</option>
              <option value="Sun">Sunday Only</option>
              <option value="Fri-Sat">Fri-Sat</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Office Radius (meters)</label>
            <input
              type="number"
              name="officeRadiusMeters"
              min={10}
              disabled={readOnly}
              value={settings.officeRadiusMeters}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332] disabled:opacity-75"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Office Latitude</label>
            <input
              type="number"
              step="any"
              name="officeLat"
              disabled={readOnly}
              value={settings.officeLat ?? ""}
              onChange={handleChange}
              placeholder="24.8607"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332] disabled:opacity-75"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Office Longitude</label>
            <input
              type="number"
              step="any"
              name="officeLng"
              disabled={readOnly}
              value={settings.officeLng ?? ""}
              onChange={handleChange}
              placeholder="67.0011"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332] disabled:opacity-75"
            />
          </div>

          {!readOnly && (
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] hover:bg-[#E6F0EB] text-[#1B4332] font-bold px-3.5 py-2 text-sm transition cursor-pointer"
              >
                <FiMapPin size={15} />
                Use Current GPS
              </button>
            </div>
          )}

          {!readOnly && (
            <div className="sm:col-span-2 lg:col-span-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Organization Settings"}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
