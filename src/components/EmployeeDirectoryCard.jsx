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
import {
  FiBriefcase,
  FiDownload,
  FiEdit2,
  FiEye,
  FiGrid,
  FiLayers,
  FiList,
  FiMail,
  FiSave,
  FiSearch,
  FiUpload,
  FiUserPlus,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { db } from "@/lib/firebase";
import { exportEmployeesToCsv } from "@/lib/hcmRules";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";
import EmployeeAddModal from "@/components/EmployeeAddModal";
import Employee360Modal from "@/components/Employee360Modal";
import EmployeeCsvModal from "@/components/EmployeeCsvModal";

export default function EmployeeDirectoryCard({ canEdit = true, canManageCsv = false }) {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState(["Engineering", "Human Resources"]);
  const [designations, setDesignations] = useState(["Software Engineer", "HR Specialist"]);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "list"
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    department: "",
    designation: "",
    phone: "",
    basicSalary: "",
    status: "Active",
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [usersSnap, configSnap] = await Promise.all([
          getDocs(collection(db, "users")),
          getDoc(doc(db, "organization", "config")),
        ]);

        setEmployees(usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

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

    loadData();
  }, []);

  const startEdit = (emp) => {
    setEditingId(emp.id);
    setEditForm({
      department: emp.department || departments[0] || "Engineering",
      designation: emp.designation || designations[0] || "Software Engineer",
      phone: emp.phone || "",
      basicSalary: String(emp.basicSalary || 50000),
      status: emp.status || "Active",
    });
  };

  const handleSave = async (id) => {
    const salary = Number(editForm.basicSalary);
    if (Number.isNaN(salary) || salary <= 0) {
      await showErrorAlert("Invalid Salary", "Basic salary must be greater than 0.");
      return;
    }

    try {
      const updates = {
        department: editForm.department,
        designation: editForm.designation,
        phone: editForm.phone.trim(),
        basicSalary: salary,
        status: editForm.status,
        updatedAt: serverTimestamp(),
      };

      await updateDoc(doc(db, "users", id), updates);
      setEmployees((prev) =>
        prev.map((emp) => (emp.id === id ? { ...emp, ...updates } : emp))
      );
      setEditingId(null);
      await showSuccessAlert("Profile Updated", "Employee record updated in directory.");
    } catch (err) {
      await showErrorAlert("Update Failed", err.message || "Could not update employee profile.");
    }
  };

  const filtered = employees.filter((emp) => {
    const q = search.toLowerCase();
    const matchesText =
      (emp.name || "").toLowerCase().includes(q) ||
      (emp.email || "").toLowerCase().includes(q) ||
      (emp.employeeCode || "").toLowerCase().includes(q) ||
      (emp.designation || "").toLowerCase().includes(q);
    const matchesDept =
      deptFilter === "All" || (emp.department || "Unassigned") === deptFilter;
    const matchesStatus =
      statusFilter === "All" || (emp.status || "Active") === statusFilter;
    return matchesText && matchesDept && matchesStatus;
  });

  const pageSize = viewMode === "grid" ? 9 : 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Title & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#E6F0EB] text-[#1B4332] flex items-center justify-center">
              <FiUsers size={19} />
            </div>
            <h2 className="text-2xl font-extrabold text-[#11221A]">Employee Directory</h2>
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#526059] mt-1">
            Personnel profiles, onboarding, CSV bulk workflows &amp; Employee 360 ({filtered.length} staff)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Grid / List Toggle */}
          <div className="inline-flex rounded-xl border border-[#DFD7CA] bg-[#FFFDF9] p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === "grid"
                  ? "bg-[#1B4332] text-white"
                  : "text-[#526059] hover:text-[#11221A]"
              }`}
              title="Grid View"
            >
              <FiGrid size={15} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === "list"
                  ? "bg-[#1B4332] text-white"
                  : "text-[#526059] hover:text-[#11221A]"
              }`}
              title="Table View"
            >
              <FiList size={15} />
            </button>
          </div>

          {canManageCsv && (
            <>
              <button
                type="button"
                onClick={() => exportEmployeesToCsv(filtered)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7CA] bg-[#FFFDF9] hover:bg-[#E6F0EB] font-bold px-3.5 py-2 text-xs transition cursor-pointer"
              >
                <FiDownload size={14} /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => setShowCsvModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7CA] bg-[#FFFDF9] hover:bg-[#E6F0EB] font-bold px-3.5 py-2 text-xs transition cursor-pointer"
              >
                <FiUpload size={14} /> Import CSV
              </button>
            </>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] hover:opacity-95 text-white font-bold px-4 py-2 text-xs shadow-xs transition cursor-pointer"
            >
              <FiUserPlus size={14} /> Add Employee
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <FiSearch size={16} className="absolute left-3.5 top-3 text-[#6E7C74]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, or employee code..."
            className="w-full rounded-xl border border-[#DFD7CA] bg-[#FFFDF9] pl-10 pr-4 py-2.5 text-sm font-semibold placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#DFD7CA] bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
        >
          <option value="All">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#DFD7CA] bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Probation">Probation</option>
          <option value="On Leave">On Leave</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-10 text-center text-sm font-medium text-[#526059]">
          Loading employee directory...
        </div>
      ) : paginated.length === 0 ? (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-10 text-center text-sm font-medium text-[#526059]">
          No matching employees found.
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {paginated.map((emp) => {
            const isEditing = editingId === emp.id;
            const statusText = emp.status || "Active";
            const isHealthyStatus = statusText === "Active" || statusText === "Probation";

            return (
              <div
                key={emp.id}
                className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs card-lift flex flex-col justify-between gap-4"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#1B4332] to-[#2D6A4F] text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                        {(emp.name || "E")[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold text-sm text-[#11221A] truncate">
                          {emp.name || "Unnamed"}
                        </p>
                        <p className="text-[11px] font-bold text-[#526059]">
                          {emp.employeeCode || emp.role?.toUpperCase() || "EMP"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                        isHealthyStatus
                          ? "bg-[#E6F0EB] text-[#1B4332]"
                          : "bg-[#FCE8E6] text-[#9B1C1C]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isHealthyStatus ? "bg-[#1B4332]" : "bg-[#9B1C1C]"
                        }`}
                      />
                      {statusText}
                    </span>
                  </div>

                  {/* Card Details / Inline Edit */}
                  {isEditing ? (
                    <div className="mt-4 space-y-2.5 text-xs">
                      <select
                        value={editForm.department}
                        onChange={(e) =>
                          setEditForm({ ...editForm, department: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#CFC6B8] bg-[#FAF7F2] px-2.5 py-1.5 font-semibold"
                      >
                        {departments.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>

                      <select
                        value={editForm.designation}
                        onChange={(e) =>
                          setEditForm({ ...editForm, designation: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#CFC6B8] bg-[#FAF7F2] px-2.5 py-1.5 font-semibold"
                      >
                        {designations.map((des) => (
                          <option key={des} value={des}>{des}</option>
                        ))}
                      </select>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min={1}
                          value={editForm.basicSalary}
                          onChange={(e) =>
                            setEditForm({ ...editForm, basicSalary: e.target.value })
                          }
                          placeholder="Basic Salary"
                          className="rounded-lg border border-[#CFC6B8] bg-[#FAF7F2] px-2.5 py-1.5 font-semibold"
                        />
                        <select
                          value={editForm.status}
                          onChange={(e) =>
                            setEditForm({ ...editForm, status: e.target.value })
                          }
                          className="rounded-lg border border-[#CFC6B8] bg-[#FAF7F2] px-2.5 py-1.5 font-semibold"
                        >
                          <option value="Active">Active</option>
                          <option value="Probation">Probation</option>
                          <option value="On Leave">On Leave</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-1.5 text-xs font-semibold text-[#526059]">
                      <p className="flex items-center gap-2 text-[#11221A]">
                        <FiBriefcase size={13} className="text-[#1B4332] shrink-0" />
                        <span className="truncate">{emp.designation || "Software Engineer"}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <FiLayers size={13} className="text-[#526059] shrink-0" />
                        <span className="truncate">{emp.department || "Engineering"}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <FiMail size={13} className="text-[#526059] shrink-0" />
                        <span className="truncate">{emp.email}</span>
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {/* Salary Strip */}
                  <div className="flex items-center justify-between rounded-xl bg-[#FAF7F2] border border-[#EDE6DA] px-3.5 py-2 text-xs">
                    <span className="font-semibold text-[#526059]">Basic Salary</span>
                    <span className="font-extrabold text-[#11221A]">
                      PKR {Number(emp.basicSalary || 0).toLocaleString()}
                    </span>
                  </div>

                  {/* Card Footer Buttons */}
                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSave(emp.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] text-white py-2 text-xs font-bold cursor-pointer"
                        >
                          <FiSave size={13} /> Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] p-2 text-[#526059] cursor-pointer"
                        >
                          <FiX size={14} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedEmployee(emp)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] hover:bg-[#E6F0EB] hover:border-[#1B4332]/30 py-2 text-xs font-bold text-[#11221A] transition cursor-pointer"
                        >
                          <FiEye size={13} /> Employee 360
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => startEdit(emp)}
                            className="rounded-xl border border-[#DFD7CA] bg-[#FAF7F2] hover:bg-[#E6F0EB] p-2 text-[#1B4332] transition cursor-pointer"
                            title="Edit Employee"
                          >
                            <FiEdit2 size={14} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-5 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DFD7CA] text-xs font-extrabold uppercase text-[#526059]">
                <th className="py-2.5 pr-4">Employee</th>
                <th className="py-2.5 pr-4">Department</th>
                <th className="py-2.5 pr-4">Designation</th>
                <th className="py-2.5 pr-4">Salary</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE6DA]">
              {paginated.map((emp) => {
                const isEditing = editingId === emp.id;
                return (
                  <tr key={emp.id} className="hover:bg-[#FAF7F2] transition-colors">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-[#11221A]">
                        {emp.name || "Unnamed"}{" "}
                        {emp.employeeCode && (
                          <span className="text-[11px] text-[#526059]">({emp.employeeCode})</span>
                        )}
                      </p>
                      <p className="text-xs text-[#526059]">{emp.email}</p>
                    </td>
                    <td className="py-3 pr-4 font-semibold">
                      {isEditing ? (
                        <select
                          value={editForm.department}
                          onChange={(e) =>
                            setEditForm({ ...editForm, department: e.target.value })
                          }
                          className="rounded-lg border border-[#CFC6B8] bg-white px-2 py-1 text-xs font-semibold"
                        >
                          {departments.map((d) => (
                            <option key={d} value={d}>{d}</option>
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
                            setEditForm({ ...editForm, designation: e.target.value })
                          }
                          className="rounded-lg border border-[#CFC6B8] bg-white px-2 py-1 text-xs font-semibold"
                        >
                          {designations.map((des) => (
                            <option key={des} value={des}>{des}</option>
                          ))}
                        </select>
                      ) : (
                        emp.designation || "Software Engineer"
                      )}
                    </td>
                    <td className="py-3 pr-4 font-bold">
                      PKR {Number(emp.basicSalary || 0).toLocaleString()}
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
                          <option value="Probation">Probation</option>
                          <option value="On Leave">On Leave</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            (emp.status || "Active") === "Active" || emp.status === "Probation"
                              ? "bg-[#E6F0EB] text-[#1B4332]"
                              : "bg-[#FCE8E6] text-[#9B1C1C]"
                          }`}
                        >
                          {emp.status || "Active"}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedEmployee(emp)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#CFC6B8] bg-[#FAF7F2] hover:bg-[#E6F0EB] px-2.5 py-1 text-xs font-bold cursor-pointer"
                        >
                          <FiEye size={13} /> 360
                        </button>
                        {canEdit &&
                          (isEditing ? (
                            <>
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
                                className="rounded-lg border border-[#CFC6B8] px-2 py-1 text-xs font-bold cursor-pointer"
                              >
                                <FiX size={13} />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEdit(emp)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#CFC6B8] bg-[#FAF7F2] hover:bg-[#E6F0EB] px-2.5 py-1 text-xs font-bold cursor-pointer"
                            >
                              <FiEdit2 size={13} /> Edit
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs font-bold">
          <span className="text-[#526059]">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-xl border border-[#DFD7CA] bg-[#FFFDF9] px-3.5 py-1.5 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-xl border border-[#DFD7CA] bg-[#FFFDF9] px-3.5 py-1.5 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showAddModal && (
        <EmployeeAddModal
          departments={departments}
          designations={designations}
          existingEmployees={employees}
          onClose={() => setShowAddModal(false)}
          onAdded={(newEmp) => setEmployees((prev) => [newEmp, ...prev])}
        />
      )}

      {showCsvModal && (
        <EmployeeCsvModal
          departments={departments}
          existingEmployees={employees}
          onClose={() => setShowCsvModal(false)}
          onImported={(newList) => setEmployees((prev) => [...newList, ...prev])}
        />
      )}

      {selectedEmployee && (
        <Employee360Modal
          employee={selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
    </div>
  );
}
