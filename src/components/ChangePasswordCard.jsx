"use client";

import { useState } from "react";
import { updatePassword } from "firebase/auth";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { FiKey, FiLock } from "react-icons/fi";
import { auth, db } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function ChangePasswordCard({
  mustChange = false,
  onChanged,
}) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      await showErrorAlert("Weak Password", "Password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      await showErrorAlert("Mismatch", "Both passwords do not match.");
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) return;

    setSaving(true);
    try {
      await updatePassword(currentUser, newPassword);
      await updateDoc(doc(db, "users", currentUser.uid), {
        mustChangePassword: false,
        updatedAt: serverTimestamp(),
      });

      setNewPassword("");
      setConfirmPassword("");
      await showSuccessAlert("Password Updated", "Your new password is active.");
      if (onChanged) onChanged();
    } catch (err) {
      await showErrorAlert(
        "Update Failed",
        err.code === "auth/requires-recent-login"
          ? "Please sign out and sign in again before changing your password."
          : err.message || "Could not update password."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A] animate-fade-up">
      <div className="flex items-center gap-2 mb-1">
        <FiKey className="text-[#1B4332]" size={19} />
        <h3 className="text-lg font-extrabold">
          {mustChange ? "Change Temporary Password" : "Account Security"}
        </h3>
      </div>
      <p className="text-sm font-medium text-[#526059] mb-4">
        {mustChange
          ? "Your account was created with a temporary password. Please set a new password now."
          : "Update your login password anytime."}
      </p>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <FiLock size={15} className="absolute left-3.5 top-3 text-[#6E7C74]" />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
        </div>

        <div className="relative">
          <FiLock size={15} className="absolute left-3.5 top-3 text-[#6E7C74]" />
          <input
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
          >
            {saving ? "Updating..." : "Update Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
