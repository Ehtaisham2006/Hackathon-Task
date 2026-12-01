"use client";

import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { FiEdit2, FiSave, FiSearch, FiUsers, FiX } from "react-icons/fi";
import { db } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function EmployeeDirectoryCard({ canEdit = true }) {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([
    "Engineering",
    "Human Resources",
  ]);
  const [designations, setDesignations] = useState([
    "Software Engineer",
    "HR Specialist",
  ]);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    department: "",
    designation: "",
    phone: "",
    status: "Active",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersSnap, configSnap] = await Promise.all([
        getDocs(collection(db, "users")),
        getDoc(doc(db, "organization", "config")),
      ]);

      const list = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setEmployees(list);

      if (configSnap.exists()) {
        const cfg = configSnap.data();
        if (Array.isArray(cfg.departments) && cfg.departments.length > 0) {
          setDepartments(cfg.departments);
        }
        if (Array.isArray(cfg.designations) && cfg.designations.length > 0) {
          setDesignations(cfg.designations);
        }
      }
    } catch (err) {
      console.error("Failed to load directory:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const startEdit = (emp) => {
    setEditingId(emp.id);
    setEditForm({
      department: emp.department || departments[0] || "Engineering",
      designation: emp.designation || designations[0] || "Software Engineer",
      phone: emp.phone || "",
      status: emp.status || "Active",
    });
  };

  const handleSave = async (id) => {
    try {
      await updateDoc(doc(db, "users", id), {
        department: editForm.department,
        designation: editForm.designation,
        phone: editForm.phone.trim(),
        status: editForm.status,
        updatedAt: serverTimestamp(),
      });

      setEmployees((prev) =>
        prev.map((emp) => (emp.id === id ? { ...emp, ...editForm } : emp))
      );
      setEditingId(null);
      await showSuccessAlert(
        "Profile Updated",
        "Employee record updated in directory."
      );
    } catch (err) {
      await showErrorAlert(
        "Update Failed",
        err.message || "Could not update employee profile."
      );
    }
  };

  const filtered = employees.filter((emp) => {
    const q = search.toLowerCase();
    const matchesText =
      (emp.name || "").toLowerCase().includes(q) ||
      (emp.email || "").toLowerCase().includes(q) ||
      (emp.designation || "").toLowerCase().includes(q);
    const matchesDept =
      deptFilter === "All" || (emp.department || "Unassigned") === deptFilter;
    return matchesText && matchesDept;
  });

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <FiUsers className="text-[#1B4332]" size={20} />
            <h2 className="text-lg font-extrabold">
              Employee Directory &amp; Profiles
            </h2>
          </div>
          <p className="text-sm font-medium text-[#526059] mt-0.5">
            Total Registered Staff: {employees.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <FiSearch
              size={15}
              className="absolute left-3 top-2.5 text-[#6E7C74]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, role..."
              className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-9 pr-3 py-1.5 text-sm font-semibold placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3 py-1.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="text-sm font-medium text-[#526059]">
          Loading employee directory...
        </p>
      ) : filtered.length === 0 ? (
        <p className="text-sm font-medium text-[#526059]">
          No matching employees found.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DFD7CA] text-xs font-extrabold uppercase text-[#526059]">
                <th className="py-2.5 pr-4">Employee</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Department</th>
                <th className="py-2.5 pr-4">Designation</th>
                <th className="py-2.5 pr-4">Phone</th>
                <th className="py-2.5 pr-4">Status</th>
                {canEdit && <th className="py-2.5 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE6DA]">
              {filtered.map((emp) => {
                const isEditing = editingId === emp.id;
                return (
                  <tr key={emp.id} className="hover:bg-[#FAF7F2]">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-[#11221A]">
                        {emp.name || "Unnamed"}
                      </p>
                      <p className="text-xs text-[#526059]">{emp.email}</p>
                    </td>

                    <td className="py-3 pr-4">
                      <span className="inline-block text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-[#E6F0EB] text-[#1B4332]">
                        {emp.role || "employee"}
                      </span>
                    </td>

                    <td className="py-3 pr-4 font-semibold">
                      {isEditing ? (
                        <select
                          value={editForm.department}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              department: e.target.value,
                            })
                          }
                          className="rounded-lg border border-[#CFC6B8] bg-white px-2 py-1 text-xs font-semibold"
                        >
                          {departments.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      ) : (
                        emp.department || "Engineering"
                      )}
                    </td>

                    <td className="py-3 pr-4 font-semibold">
                      {isEditing ? (
                        <select
                          value={editForm.designation}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              designation: e.target.value,
                            })
                          }
                          className="rounded-lg border border-[#CFC6B8] bg-white px-2 py-1 text-xs font-semibold"
                        >
                          {designations.map((des) => (
                            <option key={des} value={des}>
                              {des}
                            </option>
                          ))}
                        </select>
                      ) : (
                        emp.designation || "Software Engineer"
                      )}
                    </td>

                    <td className="py-3 pr-4 font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.phone}
                          onChange={(e) =>
                            setEditForm({ ...editForm, phone: e.target.value })
                          }
                          placeholder="0300-1234567"
                          className="w-32 rounded-lg border border-[#CFC6B8] bg-white px-2 py-1 text-xs font-semibold"
                        />
                      ) : (
                        emp.phone || "—"
                      )}
                    </td>

                    <td className="py-3 pr-4">
                      {isEditing ? (
                        <select
                          value={editForm.status}
                          onChange={(e) =>
                            setEditForm({ ...editForm, status: e.target.value })
                          }
                          className="rounded-lg border border-[#CFC6B8] bg-white px-2 py-1 text-xs font-semibold"
                        >
                          <option value="Active">Active</option>
                          <option value="On Leave">On Leave</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            (emp.status || "Active") === "Active"
                              ? "bg-[#E6F0EB] text-[#1B4332]"
                              : "bg-[#FCE8E6] text-[#9B1C1C]"
                          }`}
                        >
                          {emp.status || "Active"}
                        </span>
                      )}
                    </td>

                    {canEdit && (
                      <td className="py-3 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSave(emp.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1B4332] text-white px-2.5 py-1 text-xs font-bold cursor-pointer"
                            >
                              <FiSave size={13} /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex items-center rounded-lg border border-[#CFC6B8] px-2 py-1 text-xs font-bold cursor-pointer"
                            >
                              <FiX size={13} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(emp)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#CFC6B8] bg-[#FAF7F2] hover:bg-[#E6F0EB] px-2.5 py-1 text-xs font-bold text-[#11221A] cursor-pointer"
                          >
                            <FiEdit2 size={13} /> Edit
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}