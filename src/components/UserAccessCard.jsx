"use client";

import { useEffect, useState } from "react";
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { FiKey, FiShield, FiUserCheck, FiUserPlus, FiUserX } from "react-icons/fi";
import { auth, db, getSecondaryAuth } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function UserAccessCard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    department: "Human Resources",
    designation: "HR Specialist",
  });

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const snap = await getDocs(collection(db, "users"));
        setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error("Failed to fetch users:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleCreateHr = async (e) => {
    e.preventDefault();
    setCreating(true);

    try {
      const secondaryAuth = getSecondaryAuth();
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        form.email.trim(),
        form.password
      );

      const newProfile = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: "hr",
        department: form.department.trim() || "Human Resources",
        designation: form.designation.trim() || "HR Specialist",
        employeeCode: `HR-${String(users.length + 1).padStart(3, "0")}`,
        status: "Active",
        isActive: true,
        mustChangePassword: true,
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, "users", cred.user.uid), newProfile);
      await signOut(secondaryAuth);

      setUsers((prev) => [{ id: cred.user.uid, ...newProfile }, ...prev]);
      setForm({
        name: "",
        email: "",
        password: "",
        department: "Human Resources",
        designation: "HR Specialist",
      });

      await showSuccessAlert(
        "HR Account Created",
        `Login created for ${newProfile.email}. Temporary password must be changed on first sign-in.`
      );
    } catch (err) {
      await showErrorAlert("Create Failed", err.message || "Could not create HR user.");
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (targetUser) => {
    const nextActive = targetUser.isActive === false;
    try {
      await updateDoc(doc(db, "users", targetUser.id), {
        isActive: nextActive,
        status: nextActive ? "Active" : "Inactive",
        updatedAt: serverTimestamp(),
      });

      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUser.id
            ? { ...u, isActive: nextActive, status: nextActive ? "Active" : "Inactive" }
            : u
        )
      );

      await showSuccessAlert(
        nextActive ? "Account Activated" : "Account Deactivated",
        `${targetUser.name || targetUser.email} is now ${nextActive ? "active" : "deactivated"}.`
      );
    } catch (err) {
      await showErrorAlert("Action Failed", err.message || "Could not update status.");
    }
  };

  const handleSendReset = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email);
      await showSuccessAlert("Reset Email Sent", `Password reset link sent to ${email}.`);
    } catch (err) {
      await showErrorAlert("Reset Failed", err.message || "Could not send reset email.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Create HR Account */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <FiUserPlus className="text-[#1B4332]" size={20} />
          <h2 className="text-lg font-extrabold">Create HR Specialist Login</h2>
        </div>
        <p className="text-sm font-medium text-[#526059] mb-4">
          Provision an HR account with a temporary password (changed on first sign-in).
        </p>

        <form onSubmit={handleCreateHr} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Full Name *"
            className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Work Email *"
            className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
          <input
            type="text"
            required
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Temp Password (6+ chars) *"
            className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
          />
          <button
            type="submit"
            disabled={creating}
            className="rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-4 py-2 text-sm transition cursor-pointer disabled:opacity-60"
          >
            {creating ? "Creating..." : "Create HR Login"}
          </button>
        </form>
      </div>

      {/* All Logins Table */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <FiShield className="text-[#1B4332]" size={20} />
          <h2 className="text-lg font-extrabold">User Logins &amp; Access Control</h2>
        </div>
        <p className="text-sm font-medium text-[#526059] mb-4">
          Deactivate, reactivate, or send password reset emails for HR and employee accounts.
        </p>

        {loading ? (
          <p className="text-sm text-[#526059] font-medium">Loading accounts...</p>
        ) : users.length === 0 ? (
          <p className="text-sm text-[#526059] font-medium">No user accounts found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DFD7CA] text-xs font-extrabold uppercase text-[#526059]">
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Access</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE6DA]">
                {users.map((u) => {
                  const active = u.isActive !== false;
                  return (
                    <tr key={u.id} className="hover:bg-[#FAF7F2]">
                      <td className="py-3 pr-4">
                        <p className="font-bold">{u.name || "Unnamed"}</p>
                        <p className="text-xs text-[#526059]">{u.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="inline-block text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-[#E6F0EB] text-[#1B4332]">
                          {u.role || "employee"}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            active
                              ? "bg-[#E6F0EB] text-[#1B4332]"
                              : "bg-[#FCE8E6] text-[#9B1C1C]"
                          }`}
                        >
                          {active ? "Active" : "Deactivated"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSendReset(u.email)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#CFC6B8] bg-[#FAF7F2] hover:bg-[#E6F0EB] px-2.5 py-1 text-xs font-bold cursor-pointer"
                          >
                            <FiKey size={13} /> Reset Email
                          </button>

                          {u.role !== "admin" && (
                            <button
                              type="button"
                              onClick={() => toggleActive(u)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                                active
                                  ? "bg-[#FCE8E6] text-[#9B1C1C] hover:opacity-85"
                                  : "bg-[#E6F0EB] text-[#1B4332] hover:opacity-85"
                              }`}
                            >
                              {active ? <FiUserX size={13} /> : <FiUserCheck size={13} />}
                              {active ? "Deactivate" : "Activate"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
