"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { FiClock, FiGrid, FiUser } from "react-icons/fi";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import {
  calculateDistanceMeters,
  calculateHoursWorked,
  DEFAULT_ORG_RULES,
  evaluateCheckInStatus,
  evaluateFullDayStatus,
  formatTimeHHMM,
  getLocalDateStr,
  getStatusBadgeStyle,
} from "@/lib/hcmRules";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardShell from "@/components/DashboardShell";
import EmployeeOverviewDashboard from "@/components/EmployeeOverviewDashboard";
import EmployeeAttendanceHub from "@/components/EmployeeAttendanceHub";
import ChangePasswordCard from "@/components/ChangePasswordCard";

export default function EmployeePage() {
  const { user, userProfile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [attendanceSubTab, setAttendanceSubTab] = useState("ledger");
  const [companyName, setCompanyName] = useState("HCM Lite");
  const [rules, setRules] = useState(DEFAULT_ORG_RULES);
  const [todayRecord, setTodayRecord] = useState(null);
  const [punchBusy, setPunchBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [phoneInput, setPhoneInput] = useState(null);
  const [addressInput, setAddressInput] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const phone = phoneInput ?? (userProfile?.phone || "");
  const address = addressInput ?? (userProfile?.address || "");

  const todayStr = getLocalDateStr();
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    const loadEmployeeState = async () => {
      try {
        const [cfgSnap, attSnap] = await Promise.all([
          getDoc(doc(db, "organization", "config")),
          getDoc(doc(db, "attendance", `${uid}_${todayStr}`)),
        ]);

        if (cfgSnap.exists() && cfgSnap.data().rules) {
          const loadedRules = { ...DEFAULT_ORG_RULES, ...cfgSnap.data().rules };
          setRules(loadedRules);
          if (loadedRules.companyName) setCompanyName(loadedRules.companyName);
        }

        if (attSnap.exists()) {
          setTodayRecord({ id: attSnap.id, ...attSnap.data() });
        } else {
          setTodayRecord(null);
        }
      } catch (err) {
        console.error("Failed to load employee state:", err);
      }
    };

    loadEmployeeState();
  }, [uid, todayStr, refreshKey]);

  const checkGeofence = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported in this browser."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const distance = calculateDistanceMeters(
            pos.coords.latitude,
            pos.coords.longitude,
            Number(rules.officeLat),
            Number(rules.officeLng)
          );
          if (pos.coords.accuracy > 100) {
            reject(new Error(`GPS accuracy too low (${Math.round(pos.coords.accuracy)}m > 100m).`));
            return;
          }
          if (distance > Number(rules.officeRadiusMeters || 150)) {
            reject(
              new Error(
                `Outside office radius (${distance}m away, limit ${rules.officeRadiusMeters}m).`
              )
            );
            return;
          }
          resolve({ distance });
        },
        (err) => reject(new Error(err.message || "Unable to read GPS location.")),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

  const handleCheckIn = async ({ useGeoCamera = false, cameraReady = false } = {}) => {
    if (!uid || !userProfile) return false;
    setPunchBusy(true);

    try {
      const docRef = doc(db, "attendance", `${uid}_${todayStr}`);
      const existing = await getDoc(docRef);
      if (existing.exists()) {
        setTodayRecord({ id: existing.id, ...existing.data() });
        await showErrorAlert("Already Checked In", "Only one check-in per day is allowed.");
        return false;
      }

      let source = "web";
      let distanceMeters = null;

      if (useGeoCamera) {
        if (!cameraReady) {
          await showErrorAlert("Camera Not Ready", "Wait for live camera preview before check-in.");
          return false;
        }
        const geo = await checkGeofence();
        source = "camera";
        distanceMeters = geo.distance;
      }

      const timeStr = formatTimeHHMM(new Date());
      const checkInStatus = evaluateCheckInStatus(timeStr, rules);

      const newRecord = {
        employeeId: uid,
        employeeName: userProfile.name || userProfile.email,
        employeeCode: userProfile.employeeCode || "",
        department: userProfile.department || "Engineering",
        date: todayStr,
        checkInTime: timeStr,
        checkOutTime: "",
        hoursWorked: 0,
        status: checkInStatus,
        source,
        distanceMeters,
        checkInAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(docRef, newRecord);
      setTodayRecord({ id: `${uid}_${todayStr}`, ...newRecord });
      setRefreshKey((k) => k + 1);

      await showSuccessAlert(
        "Punched In",
        `Recorded at ${timeStr} (${checkInStatus === "late" ? "Late" : "On Time"}).`
      );
      return true;
    } catch (err) {
      await showErrorAlert("Check-In Failed", err.message || "Unable to check in.");
      return false;
    } finally {
      setPunchBusy(false);
    }
  };

  const handleCheckOut = async () => {
    if (!uid || !todayRecord || todayRecord.checkOutTime) return;
    setPunchBusy(true);

    try {
      const outTimeStr = formatTimeHHMM(new Date());
      const hours = calculateHoursWorked(todayRecord.checkInTime, outTimeStr);
      const finalStatus = evaluateFullDayStatus(todayRecord.checkInTime, outTimeStr, rules);

      await updateDoc(doc(db, "attendance", `${uid}_${todayStr}`), {
        checkOutTime: outTimeStr,
        hoursWorked: hours,
        status: finalStatus,
        checkOutAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setTodayRecord((prev) => ({
        ...prev,
        checkOutTime: outTimeStr,
        hoursWorked: hours,
        status: finalStatus,
      }));
      setRefreshKey((k) => k + 1);

      await showSuccessAlert(
        "Punched Out",
        `Checked out at ${outTimeStr} • Worked ${hours} hrs (${getStatusBadgeStyle(finalStatus).label}).`
      );
    } catch (err) {
      await showErrorAlert("Check-Out Failed", err.message || "Unable to check out.");
    } finally {
      setPunchBusy(false);
    }
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    if (!uid) return;
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, "users", uid), {
        phone: phone.trim(),
        address: address.trim(),
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      await showSuccessAlert("Profile Updated", "Phone and address saved.");
    } catch (err) {
      await showErrorAlert("Error", err.message || "Update failed.");
    } finally {
      setSavingProfile(false);
    }
  };

  const navItems = [
    { key: "overview", label: "My Dashboard", icon: <FiGrid size={17} /> },
    { key: "attendance", label: "Attendance & Corrections", icon: <FiClock size={17} /> },
    { key: "profile", label: "My Profile", icon: <FiUser size={17} /> },
  ];

  const isCheckedIn = Boolean(todayRecord?.checkInTime);
  const isCompleted = Boolean(todayRecord?.checkOutTime);

  const quickAction = {
    label: isCompleted
      ? `Done (${todayRecord.hoursWorked}h)`
      : isCheckedIn
      ? "Punch Out Now"
      : "Punch In Now",
    done: isCompleted,
    disabled: punchBusy || isCompleted,
    onClick: isCheckedIn ? handleCheckOut : () => handleCheckIn({}),
  };

  return (
    <ProtectedRoute allowedRole="employee">
      <DashboardShell
        portalTitle="Employee Portal"
        companyName={companyName}
        userName={userProfile?.name || "Employee"}
        userRole="Employee"
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === "attendance") setAttendanceSubTab("ledger");
        }}
        navItems={navItems}
        quickAction={quickAction}
      >
        <div className="space-y-6">
          {userProfile?.mustChangePassword && (
            <ChangePasswordCard mustChange onChanged={refreshProfile} />
          )}

          {activeTab === "overview" && (
            <EmployeeOverviewDashboard
              userProfile={userProfile}
              todayRecord={todayRecord}
              onQuickCheckIn={() => handleCheckIn({})}
              onQuickCheckOut={handleCheckOut}
              punchBusy={punchBusy}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                if (tab === "attendance") setAttendanceSubTab("ledger");
              }}
              onOpenCorrections={() => {
                setAttendanceSubTab("corrections");
                setActiveTab("attendance");
              }}
              refreshKey={refreshKey}
            />
          )}

          {activeTab === "attendance" && (
            <EmployeeAttendanceHub
              key={attendanceSubTab}
              userProfile={userProfile}
              todayRecord={todayRecord}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              punchBusy={punchBusy}
              refreshKey={refreshKey}
              initialSubTab={attendanceSubTab}
            />
          )}

          {activeTab === "profile" && (
            <div className="space-y-6 animate-fade-up">
              <div className="rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-xs space-y-5">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#1B4332] to-[#2D6A4F] text-white flex items-center justify-center font-extrabold text-lg">
                    {(userProfile?.name || "E")[0].toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-[#11221A]">
                      {userProfile?.name || "Employee Profile"}
                    </h2>
                    <p className="text-xs font-semibold text-[#526059]">
                      {userProfile?.employeeCode || "EMP"} • {userProfile?.designation || "Staff"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
                    <p className="text-xs text-[#526059] font-bold">Work Email</p>
                    <p className="font-extrabold mt-0.5">{userProfile?.email || "—"}</p>
                  </div>
                  <div className="rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
                    <p className="text-xs text-[#526059] font-bold">Department &amp; Designation</p>
                    <p className="font-extrabold mt-0.5">
                      {userProfile?.department || "Engineering"} —{" "}
                      {userProfile?.designation || "Software Engineer"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
                    <p className="text-xs text-[#526059] font-bold">Joining Date</p>
                    <p className="font-extrabold mt-0.5">{userProfile?.joiningDate || "—"}</p>
                  </div>
                  <div className="rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] p-3.5">
                    <p className="text-xs text-[#526059] font-bold">Employment Status</p>
                    <p className="font-extrabold mt-0.5">{userProfile?.status || "Active"}</p>
                  </div>
                </div>

                <form onSubmit={handleSaveContact} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-extrabold mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="e.g. 0300-1234567"
                      className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold mb-1">Home Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddressInput(e.target.value)}
                      placeholder="e.g. Gulshan-e-Iqbal, Karachi"
                      className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
                    >
                      {savingProfile ? "Saving..." : "Update Contact Details"}
                    </button>
                  </div>
                </form>
              </div>

              <ChangePasswordCard onChanged={refreshProfile} />
            </div>
          )}
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
