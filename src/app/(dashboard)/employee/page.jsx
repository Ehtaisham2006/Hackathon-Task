"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import DashboardShell from "@/components/DashboardShell";
import RoleWelcomeCard from "@/components/RoleWelcomeCard";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function EmployeePage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [uid, setUid] = useState("");
  const [profile, setProfile] = useState(null);
  const [quotas, setQuotas] = useState({ annual: 14, sick: 8, casual: 10 });
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const navItems = [
    { key: "overview", label: "My Dashboard" },
    { key: "profile", label: "My Profile" },
  ];

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      setUid(user.uid);
      const [userSnap, configSnap] = await Promise.all([
        getDoc(doc(db, "users", user.uid)),
        getDoc(doc(db, "organization", "config")),
      ]);
      if (userSnap.exists()) {
        const data = userSnap.data();
        setProfile(data);
        setPhone(data.phone || "");
      }
      if (configSnap.exists() && configSnap.data().quotas) {
        setQuotas((prev) => ({ ...prev, ...configSnap.data().quotas }));
      }
    });
    return () => unsub();
  }, []);

  const handleSavePhone = async (e) => {
    e.preventDefault();
    if (!uid) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", uid), {
        phone: phone.trim(),
        updatedAt: serverTimestamp(),
      });
      await showSuccessAlert("Saved", "Phone number updated.");
    } catch (err) {
      await showErrorAlert("Error", err.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="Employee Portal"
      userName={profile?.name || "Employee"}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      navItems={navItems}
    >
      <div className="space-y-6">
        <RoleWelcomeCard
          badge="Employee Role"
          title="Employee Workspace"
          description="View your leave balances and manage your contact details."
        />

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5">
              <p className="text-xs font-extrabold uppercase text-[#526059]">
                Annual Leave Balance
              </p>
              <p className="text-2xl font-extrabold mt-2">{quotas.annual} Days</p>
            </div>
            <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5">
              <p className="text-xs font-extrabold uppercase text-[#526059]">
                Casual Leave Balance
              </p>
              <p className="text-2xl font-extrabold mt-2">{quotas.casual} Days</p>
            </div>
            <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5">
              <p className="text-xs font-extrabold uppercase text-[#526059]">
                Sick Leave Balance
              </p>
              <p className="text-2xl font-extrabold mt-2">{quotas.sick} Days</p>
            </div>
          </div>
        )}

        {activeTab === "profile" && (
          <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 space-y-4">
            <h2 className="text-lg font-extrabold">My Employee Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
                <p className="text-xs text-[#526059] font-bold">Name</p>
                <p className="font-extrabold">{profile?.name || "—"}</p>
              </div>
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
                <p className="text-xs text-[#526059] font-bold">Email</p>
                <p className="font-extrabold">{profile?.email || "—"}</p>
              </div>
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
                <p className="text-xs text-[#526059] font-bold">
                  Department &amp; Designation
                </p>
                <p className="font-extrabold">
                  {profile?.department || "Engineering"} —{" "}
                  {profile?.designation || "Software Engineer"}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
                <p className="text-xs text-[#526059] font-bold">Status</p>
                <p className="font-extrabold">{profile?.status || "Active"}</p>
              </div>
            </div>

            <form onSubmit={handleSavePhone} className="flex flex-wrap gap-3">
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 0300-1234567"
                className="flex-1 min-w-[200px] rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
              />
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#1B4332] text-white font-bold px-4 py-2 text-sm cursor-pointer disabled:opacity-60"
              >
                {saving ? "Saving..." : "Update Phone"}
              </button>
            </form>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}