export const DEFAULT_ORG_RULES = {
  companyName: "HCM Lite",
  officeStart: "09:00",
  graceMinutes: 15,
  halfDayHours: 5,
  weekend: "Sat-Sun",
  officeLat: 24.8607,
  officeLng: 67.0011,
  officeRadiusMeters: 150,
};

export const DEFAULT_QUOTAS = {
  annual: 14,
  sick: 8,
  casual: 10,
  unpaid: 0,
};

export function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatTimeHHMM(date = new Date()) {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function timeStrToMinutes(timeStr = "09:00") {
  const [h, m] = String(timeStr).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function isWeekendDay(dateStr, weekendSetting = "Sat-Sun") {
  const [y, m, d] = dateStr.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  if (weekendSetting === "Fri-Sat") return day === 5 || day === 6;
  if (weekendSetting === "Sun") return day === 0;
  return day === 0 || day === 6; // Default Sat-Sun
}

export function isHolidayDate(dateStr, holidays = []) {
  return holidays.some((item) => {
    if (typeof item === "string") {
      return item.startsWith(dateStr);
    }
    return item?.date === dateStr;
  });
}

// Haversine formula in meters for optional camera/GPS check-in
export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// M4 Business Rule: Late after officeStart + graceMinutes
export function evaluateCheckInStatus(checkInTimeStr, rules = DEFAULT_ORG_RULES) {
  const startMin = timeStrToMinutes(rules.officeStart || "09:00");
  const grace = Number(rules.graceMinutes ?? 15);
  const checkInMin = timeStrToMinutes(checkInTimeStr);
  return checkInMin > startMin + grace ? "late" : "present";
}

// M4 Business Rule: half_day if worked hours < halfDayHours
export function calculateHoursWorked(checkInTimeStr, checkOutTimeStr) {
  const inMin = timeStrToMinutes(checkInTimeStr);
  const outMin = timeStrToMinutes(checkOutTimeStr);
  if (outMin <= inMin) return 0;
  return Number(((outMin - inMin) / 60).toFixed(2));
}

export function evaluateFullDayStatus(
  checkInTimeStr,
  checkOutTimeStr,
  rules = DEFAULT_ORG_RULES
) {
  if (!checkInTimeStr) return "absent";
  if (!checkOutTimeStr) return "missing_checkout";

  const hours = calculateHoursWorked(checkInTimeStr, checkOutTimeStr);
  const minHalfDay = Number(rules.halfDayHours ?? 5);

  if (hours < minHalfDay) return "half_day";
  return evaluateCheckInStatus(checkInTimeStr, rules);
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case "present":
      return { label: "Present", cls: "bg-[#E6F0EB] text-[#1B4332]" };
    case "late":
      return { label: "Late", cls: "bg-[#FEF3C7] text-[#92400E]" };
    case "half_day":
      return { label: "Half Day", cls: "bg-[#E0F2FE] text-[#075985]" };
    case "missing_checkout":
      return { label: "Missing Checkout", cls: "bg-[#FFEDD5] text-[#9A3412]" };
    case "absent":
      return { label: "Absent", cls: "bg-[#FCE8E6] text-[#9B1C1C]" };
    case "checked_in":
      return { label: "Checked In", cls: "bg-[#E6F0EB] text-[#1B4332]" };
    default:
      return { label: status || "—", cls: "bg-[#FAF7F2] text-[#526059]" };
  }
}

// M3 CSV Dry-Run Validator
export function validateCsvEmployeeRows(
  rows,
  existingEmployees = [],
  knownDepartments = []
) {
  const existingEmails = new Set(
    existingEmployees.map((e) => (e.email || "").toLowerCase().trim())
  );
  const existingCodes = new Set(
    existingEmployees
      .map((e) => (e.employeeCode || "").toUpperCase().trim())
      .filter(Boolean)
  );
  const seenEmails = new Set();
  const seenCodes = new Set();
  const deptSet = new Set(knownDepartments.map((d) => d.toLowerCase().trim()));

  const errors = [];
  const validRows = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

  rows.forEach((raw, idx) => {
    const rowNum = idx + 2; // row 1 is CSV header
    const rowErrors = [];

    const employeeCode = (raw.employeeCode || "").trim().toUpperCase();
    const name = (raw.name || "").trim();
    const email = (raw.email || "").trim().toLowerCase();
    const department = (raw.department || "").trim();
    const designation = (raw.designation || "").trim();
    const joiningDate = (raw.joiningDate || "").trim();
    const salary = Number(raw.basicSalary);

    if (!employeeCode) {
      rowErrors.push({ row: rowNum, field: "employeeCode", reason: "Employee code is required" });
    } else if (existingCodes.has(employeeCode) || seenCodes.has(employeeCode)) {
      rowErrors.push({ row: rowNum, field: "employeeCode", reason: `Duplicate code "${employeeCode}"` });
    }

    if (!name) {
      rowErrors.push({ row: rowNum, field: "name", reason: "Name is required" });
    }

    if (!email) {
      rowErrors.push({ row: rowNum, field: "email", reason: "Email is required" });
    } else if (!emailRegex.test(email)) {
      rowErrors.push({ row: rowNum, field: "email", reason: `Invalid email "${email}"` });
    } else if (existingEmails.has(email) || seenEmails.has(email)) {
      rowErrors.push({ row: rowNum, field: "email", reason: `Email "${email}" already exists` });
    }

    if (!department) {
      rowErrors.push({ row: rowNum, field: "department", reason: "Department is required" });
    } else if (deptSet.size > 0 && !deptSet.has(department.toLowerCase())) {
      rowErrors.push({ row: rowNum, field: "department", reason: `Unknown department "${department}"` });
    }

    if (!designation) {
      rowErrors.push({ row: rowNum, field: "designation", reason: "Designation is required" });
    }

    if (!joiningDate || !isoDateRegex.test(joiningDate)) {
      rowErrors.push({ row: rowNum, field: "joiningDate", reason: "Use ISO date YYYY-MM-DD" });
    }

    if (!raw.basicSalary || Number.isNaN(salary) || salary <= 0) {
      rowErrors.push({ row: rowNum, field: "basicSalary", reason: "Salary must be > 0" });
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
    } else {
      seenEmails.add(email);
      seenCodes.add(employeeCode);
      validRows.push({
        employeeCode,
        name,
        email,
        department,
        designation,
        joiningDate,
        basicSalary: salary,
        phone: (raw.phone || "").trim(),
        address: (raw.address || "").trim(),
      });
    }
  });

  return { validRows, errors };
}

export function parseCsvText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim());
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = values[i] || "";
    });
    return obj;
  });
}

export function exportEmployeesToCsv(employees = []) {
  const headers = [
    "employeeCode",
    "name",
    "email",
    "role",
    "department",
    "designation",
    "joiningDate",
    "basicSalary",
    "phone",
    "address",
    "status",
  ];
  const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const lines = [
    headers.join(","),
    ...employees.map((emp) => headers.map((h) => escape(emp[h])).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hcm-employees-${getLocalDateStr()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
