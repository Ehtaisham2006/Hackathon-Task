"use client";

import { useState } from "react";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { FiAlertTriangle, FiCheckCircle, FiDownload, FiUpload, FiX } from "react-icons/fi";
import { db, getSecondaryAuth } from "@/lib/firebase";
import { parseCsvText, validateCsvEmployeeRows } from "@/lib/hcmRules";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function EmployeeCsvModal({
  departments = [],
  existingEmployees = [],
  onClose,
  onImported,
}) {
  const [dryRunResult, setDryRunResult] = useState(null);
  const [importing, setImporting] = useState(false);

  const downloadSample = () => {
    const sample = [
      "employeeCode,name,email,department,designation,joiningDate,basicSalary,phone,address",
      `EMP-101,Sara Ahmed,sara.ahmed@company.com,${departments[0] || "Engineering"},Software Engineer,2026-10-01,85000,0300-1112233,Karachi`,
      `EMP-102,Bilal Raza,bilal.raza@company.com,${departments[0] || "Engineering"},QA Engineer,2026-10-05,65000,0321-4445566,Lahore`,
    ].join("\n");

    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hcm-employees-sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const parsedRows = parseCsvText(text);
    const result = validateCsvEmployeeRows(parsedRows, existingEmployees, departments);
    setDryRunResult(result);
  };

  const handleConfirmImport = async () => {
    if (!dryRunResult || dryRunResult.validRows.length === 0) return;
    setImporting(true);

    const importedList = [];
    const secondaryAuth = getSecondaryAuth();

    try {
      for (const row of dryRunResult.validRows) {
        const tempPass = `Hcm@${row.employeeCode}`;
        const cred = await createUserWithEmailAndPassword(
          secondaryAuth,
          row.email,
          tempPass
        );

        const docData = {
          ...row,
          role: "employee",
          status: "Active",
          isActive: true,
          mustChangePassword: true,
          createdAt: serverTimestamp(),
        };

        await setDoc(doc(db, "users", cred.user.uid), docData);
        await signOut(secondaryAuth);
        importedList.push({ id: cred.user.uid, ...docData });
      }

      onImported(importedList);
      await showSuccessAlert(
        "CSV Import Complete",
        `${importedList.length} employee(s) imported and logins created.`
      );
      onClose();
    } catch (err) {
      await showErrorAlert("Import Error", err.message || "Some rows failed to import.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#11221A]/45 p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xl max-h-[90vh] overflow-y-auto animate-scale-in">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EDE6DA]">
          <div className="flex items-center gap-2">
            <FiUpload className="text-[#1B4332]" size={20} />
            <h3 className="text-lg font-extrabold">CSV Import with Dry-Run Validation</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#FAF7F2] cursor-pointer"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-4 mb-4">
          <div className="text-xs font-medium text-[#526059]">
            Required columns:{" "}
            <span className="font-bold text-[#11221A]">
              employeeCode, name, email, department, designation, joiningDate, basicSalary
            </span>
          </div>
          <button
            type="button"
            onClick={downloadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFC6B8] bg-white hover:bg-[#E6F0EB] px-3 py-1.5 text-xs font-bold text-[#1B4332] cursor-pointer"
          >
            <FiDownload size={13} /> Sample CSV
          </button>
        </div>

        <label className="block rounded-2xl border-2 border-dashed border-[#CFC6B8] bg-[#FAF7F2] p-6 text-center cursor-pointer hover:border-[#1B4332] transition mb-4">
          <FiUpload size={22} className="mx-auto text-[#1B4332] mb-2" />
          <p className="text-sm font-bold">Select a .csv file to run dry-run check</p>
          <p className="text-xs text-[#526059] mt-0.5">
            Validates unique code, valid/unique email, known department, ISO date, and salary &gt; 0
          </p>
          <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
        </label>

        {dryRunResult && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#E6F0EB] p-3 text-[#1B4332]">
                <p className="text-xs font-bold uppercase flex items-center gap-1">
                  <FiCheckCircle size={14} /> Valid Rows
                </p>
                <p className="text-xl font-extrabold mt-0.5">{dryRunResult.validRows.length}</p>
              </div>
              <div className="rounded-xl bg-[#FCE8E6] p-3 text-[#9B1C1C]">
                <p className="text-xs font-bold uppercase flex items-center gap-1">
                  <FiAlertTriangle size={14} /> Validation Errors
                </p>
                <p className="text-xl font-extrabold mt-0.5">{dryRunResult.errors.length}</p>
              </div>
            </div>

            {dryRunResult.errors.length > 0 && (
              <div className="max-h-48 overflow-y-auto rounded-xl border border-[#F5C2C0] bg-[#FFFDF9] p-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EDE6DA] font-extrabold text-[#9B1C1C]">
                      <th className="py-1.5 pr-3">Row</th>
                      <th className="py-1.5 pr-3">Field</th>
                      <th className="py-1.5">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE6DA]">
                    {dryRunResult.errors.map((err, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-3 font-bold">#{err.row}</td>
                        <td className="py-1.5 pr-3 font-semibold">{err.field}</td>
                        <td className="py-1.5 text-[#526059]">{err.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#CFC6B8] px-4 py-2 text-sm font-bold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={importing || dryRunResult.validRows.length === 0}
                onClick={handleConfirmImport}
                className="rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2 text-sm transition cursor-pointer disabled:opacity-50"
              >
                {importing
                  ? "Importing..."
                  : `Import ${dryRunResult.validRows.length} Valid Row(s)`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
