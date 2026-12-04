"use client";

import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { FiClock, FiGrid, FiSettings, FiUser, FiUsers } from "react-icons/fi";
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
import HrOverviewDashboard from "@/components/HrOverviewDashboard";
import EmployeeDirectoryCard from "@/components/EmployeeDirectoryCard";
import AttendanceShiftHub from "@/components/AttendanceShiftHub";
import OrgSettingsCard from "@/components/OrgSettingsCard";
import OrgListManagerCard from "@/components/OrgListManagerCard";
import LeaveQuotasCard from "@/components/LeaveQuotasCard";
import ChangePasswordCard from "@/components/ChangePasswordCard";

export default function HrPage() {
  const { userProfile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [companyName, setCompanyName] = useState("HCM Lite");
  const [rules, setRules] = useState(DEFAULT_ORG_RULES);
  const [todayRecord, setTodayRecord] = useState(null);
  const [pendingCorrections, setPendingCorrections] = useState(0);
  const [punchBusy, setPunchBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const todayStr = getLocalDateStr();
  const uid = userProfile?.id;

  useEffect(() => {
    if (!uid) return;
    const loadHrState = async () => {
      try {
        const [cfgSnap, attSnap, corrSnap] = await Promise.all([
          getDoc(doc(db, "organization", "config")),
          getDoc(doc(db, "attendance", `${uid}_${todayStr}`)),
          getDocs(query(collection(db, "attendanceCorrections"), where("status", "==", "Pending"))),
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

        setPendingCorrections(corrSnap.size);
      } catch (err) {
        console.error("Failed to load HR state:", err);
      }
    };

    loadHrState();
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
    if (!uid) return false;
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
        department: userProfile.department || "Human Resources",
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

  const navItems = [
    { key: "overview", label: "Dashboard", icon: <FiGrid size={17} /> },
    { key: "directory", label: "Employee Directory", icon: <FiUsers size={17} /> },
    {
      key: "attendance",
      label: "Attendance Logs",
      icon: <FiClock size={17} />,
      badge: pendingCorrections,
    },
    { key: "org", label: "Organization View", icon: <FiSettings size={17} /> },
    { key: "profile", label: "My Account", icon: <FiUser size={17} /> },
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
    <ProtectedRoute allowedRole="hr">
      <DashboardShell
        portalTitle="HR Portal"
        companyName={companyName}
        userName={userProfile?.name || "HR Specialist"}
        userRole="HR"
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        navItems={navItems}
        quickAction={quickAction}
      >
        <div className="space-y-6">
          {userProfile?.mustChangePassword && (
            <ChangePasswordCard mustChange onChanged={refreshProfile} />
          )}

          {activeTab === "overview" && (
            <HrOverviewDashboard
              userProfile={userProfile}
              todayRecord={todayRecord}
              onQuickCheckIn={() => handleCheckIn({})}
              onQuickCheckOut={handleCheckOut}
              punchBusy={punchBusy}
              onSelectTab={setActiveTab}
              refreshKey={refreshKey}
            />
          )}

          {activeTab === "directory" && <EmployeeDirectoryCard canEdit canManageCsv />}

          {activeTab === "attendance" && (
            <AttendanceShiftHub
              userProfile={userProfile}
              todayRecord={todayRecord}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              punchBusy={punchBusy}
              refreshKey={refreshKey}
              onUpdated={() => setRefreshKey((k) => k + 1)}
            />
          )}

          {activeTab === "org" && (
            <div className="space-y-6">
              <OrgSettingsCard readOnly />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <OrgListManagerCard
                  fieldKey="departments"
                  title="Departments"
                  subtitle="Configured company departments (view only)."
                  initialItems={["Engineering", "Human Resources"]}
                  readOnly
                />
                <OrgListManagerCard
                  fieldKey="designations"
                  title="Designations"
                  subtitle="Configured job designations (view only)."
                  initialItems={["Software Engineer", "HR Specialist"]}
                  readOnly
                />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <LeaveQuotasCard readOnly />
                <OrgListManagerCard
                  fieldKey="holidays"
                  title="Public Holidays"
                  subtitle="Configured holidays list (view only)."
                  readOnly
                />
              </div>
            </div>
          )}

          {activeTab === "profile" && <ChangePasswordCard onChanged={refreshProfile} />}
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
