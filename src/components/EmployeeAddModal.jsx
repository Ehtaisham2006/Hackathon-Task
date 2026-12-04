"use client";

import { useState } from "react";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { FiUserPlus, FiX } from "react-icons/fi";
import { db, getSecondaryAuth } from "@/lib/firebase";
import { getLocalDateStr } from "@/lib/hcmRules";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function EmployeeAddModal({
  departments = [],
  designations = [],
  existingEmployees = [],
  onClose,
  onAdded,
}) {
  const nextNum = String(existingEmployees.length + 1).padStart(3, "0");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    employeeCode: `EMP-${nextNum}`,
    name: "",
    email: "",
    tempPassword: `Hcm@${nextNum}12`,
    department: departments[0] || "Engineering",
    designation: designations[0] || "Software Engineer",
    joiningDate: getLocalDateStr(),
    basicSalary: "60000",
    phone: "",
    address: "",
    status: "Active",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanCode = form.employeeCode.trim().toUpperCase();
    const cleanEmail = form.email.trim().toLowerCase();
    const salary = Number(form.basicSalary);

    if (existingEmployees.some((emp) => (emp.employeeCode || "").toUpperCase() === cleanCode)) {
      await showErrorAlert("Duplicate Code", `Employee code ${cleanCode} already exists.`);
      return;
    }

    if (Number.isNaN(salary) || salary <= 0) {
      await showErrorAlert("Invalid Salary", "Basic salary must be greater than 0.");
      return;
    }

    setSaving(true);
    try {
      const secondaryAuth = getSecondaryAuth();
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        cleanEmail,
        form.tempPassword
      );

      const employeeData = {
        employeeCode: cleanCode,
        name: form.name.trim(),
        email: cleanEmail,
        role: "employee",
        department: form.department,
        designation: form.designation,
        joiningDate: form.joiningDate,
        basicSalary: salary,
        phone: form.phone.trim(),
        address: form.address.trim(),
        status: form.status,
        isActive: true,
        mustChangePassword: true,
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, "users", cred.user.uid), employeeData);
      await signOut(secondaryAuth);

      onAdded({ id: cred.user.uid, ...employeeData });
      await showSuccessAlert(
        "Employee Registered",
        `Login created for ${cleanEmail} with temporary password "${form.tempPassword}".`
      );
      onClose();
    } catch (err) {
      await showErrorAlert("Registration Failed", err.message || "Could not register employee.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#11221A]/45 p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xl max-h-[90vh] overflow-y-auto animate-scale-in">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EDE6DA]">
          <div className="flex items-center gap-2">
            <FiUserPlus className="text-[#1B4332]" size={20} />
            <h3 className="text-lg font-extrabold">Register New Employee</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#FAF7F2] cursor-pointer"
          >
            <FiX size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-extrabold mb-1">Employee Code *</label>
            <input
              type="text"
              required
              value={form.employeeCode}
              onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Ayesha Khan"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Work Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="ayesha@company.com"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Temporary Password *</label>
            <input
              type="text"
              required
              minLength={6}
              value={form.tempPassword}
              onChange={(e) => setForm({ ...form, tempPassword: e.target.value })}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Department *</label>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Designation *</label>
            <select
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            >
              {designations.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Joining Date *</label>
            <input
              type="date"
              required
              value={form.joiningDate}
              onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Basic Salary (PKR) *</label>
            <input
              type="number"
              required
              min={1}
              value={form.basicSalary}
              onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="0300-1234567"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            >
              <option value="Active">Active</option>
              <option value="Probation">Probation</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-extrabold mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Street, City"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#CFC6B8] px-4 py-2 text-sm font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2 text-sm transition cursor-pointer disabled:opacity-60"
            >
              {saving ? "Creating Login..." : "Create Employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
