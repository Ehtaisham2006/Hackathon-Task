"use client";

import { useEffect, useRef, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { FiCamera, FiCheckCircle, FiClock, FiLogIn, FiLogOut, FiMapPin } from "react-icons/fi";
import { db } from "@/lib/firebase";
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

export default function AttendanceCheckInCard({ userProfile, onRecordUpdated }) {
  const [rules, setRules] = useState(DEFAULT_ORG_RULES);
  const [todayRecord, setTodayRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [nowText, setNowText] = useState(() => new Date().toLocaleTimeString());

  // Optional camera + GPS check-in state
  const [useGeoCamera, setUseGeoCamera] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const todayStr = getLocalDateStr();
  const uid = userProfile?.id;

  useEffect(() => {
    const timer = setInterval(() => {
      setNowText(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!uid) return;
    const loadToday = async () => {
      try {
        const [attSnap, configSnap] = await Promise.all([
          getDoc(doc(db, "attendance", `${uid}_${todayStr}`)),
          getDoc(doc(db, "organization", "config")),
        ]);
        if (configSnap.exists() && configSnap.data().rules) {
          setRules((prev) => ({ ...prev, ...configSnap.data().rules }));
        }
        if (attSnap.exists()) {
          setTodayRecord({ id: attSnap.id, ...attSnap.data() });
        }
      } catch (err) {
        console.error("Failed to load today's attendance:", err);
      } finally {
        setLoading(false);
      }
    };
    loadToday();
  }, [uid, todayStr]);

  useEffect(() => {
    const startCam = async () => {
      if (!useGeoCamera) {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        setCameraReady(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraReady(true);
      } catch {
        setUseGeoCamera(false);
        showErrorAlert("Camera Blocked", "Allow camera access or use standard web check-in.");
      }
    };
    startCam();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [useGeoCamera]);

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
          resolve({ distance, accuracy: Math.round(pos.coords.accuracy) });
        },
        (err) => reject(new Error(err.message || "Unable to read GPS location.")),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

  const handleCheckIn = async () => {
    if (!uid) return;
    setBusy(true);

    try {
      const docRef = doc(db, "attendance", `${uid}_${todayStr}`);
      const existing = await getDoc(docRef);
      if (existing.exists()) {
        setTodayRecord({ id: existing.id, ...existing.data() });
        await showErrorAlert("Already Checked In", "Only one check-in per day is allowed.");
        return;
      }

      let source = "web";
      let distanceMeters = null;

      if (useGeoCamera) {
        if (!cameraReady) {
          await showErrorAlert("Camera Not Ready", "Wait for live camera preview before check-in.");
          return;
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
        department: userProfile.department || "Unassigned",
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
      setUseGeoCamera(false);
      if (onRecordUpdated) onRecordUpdated();

      await showSuccessAlert(
        "Checked In",
        `Recorded at ${timeStr} (${checkInStatus === "late" ? "Late" : "On Time"}).`
      );
    } catch (err) {
      await showErrorAlert("Check-In Failed", err.message || "Unable to check in.");
    } finally {
      setBusy(false);
    }
  };

  const handleCheckOut = async () => {
    if (!uid || !todayRecord) return;
    if (todayRecord.checkOutTime) {
      await showErrorAlert("Already Checked Out", "Today's attendance is already complete.");
      return;
    }

    setBusy(true);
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
      if (onRecordUpdated) onRecordUpdated();

      await showSuccessAlert(
        "Checked Out",
        `Checked out at ${outTimeStr} • Worked ${hours} hrs (${getStatusBadgeStyle(finalStatus).label}).`
      );
    } catch (err) {
      await showErrorAlert("Check-Out Failed", err.message || "Unable to check out.");
    } finally {
      setBusy(false);
    }
  };

  const badge = todayRecord ? getStatusBadgeStyle(todayRecord.status) : null;

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border border-[#DFD7CA] p-6 shadow-sm text-[#11221A] animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FiClock className="text-[#1B4332]" size={20} />
            <h2 className="text-lg font-extrabold">Daily Web Check-In / Check-Out</h2>
          </div>
          <p className="text-xs font-semibold text-[#526059] mt-1">
            Date: <span className="text-[#11221A]">{todayStr}</span> • Office Start:{" "}
            <span className="text-[#11221A]">{rules.officeStart}</span> (Grace{" "}
            {rules.graceMinutes}m, Half-day &lt; {rules.halfDayHours}h)
          </p>
        </div>

        <div className="text-right">
          <p className="text-2xl font-extrabold tabular-nums text-[#1B4332]">{nowText}</p>
          {badge && (
            <span className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full mt-1 ${badge.cls}`}>
              {badge.label}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#526059] mt-4 font-medium">Loading today&apos;s status...</p>
      ) : (
        <div className="mt-5 space-y-4">
          {/* Today's Status Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
              <p className="text-[11px] font-bold text-[#526059] uppercase">Check-In</p>
              <p className="text-base font-extrabold mt-0.5">
                {todayRecord?.checkInTime || "Not Checked In"}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
              <p className="text-[11px] font-bold text-[#526059] uppercase">Check-Out</p>
              <p className="text-base font-extrabold mt-0.5">
                {todayRecord?.checkOutTime || "Pending"}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-3">
              <p className="text-[11px] font-bold text-[#526059] uppercase">Worked Hours</p>
              <p className="text-base font-extrabold mt-0.5">
                {todayRecord?.hoursWorked ? `${todayRecord.hoursWorked} hrs` : "0 hrs"}
              </p>
            </div>
          </div>

          {/* Optional Camera + GPS Toggle before check-in */}
          {!todayRecord && (
            <div className="space-y-3">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#526059] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useGeoCamera}
                  onChange={(e) => setUseGeoCamera(e.target.checked)}
                  className="accent-[#1B4332] h-4 w-4"
                />
                <FiCamera size={14} className="text-[#1B4332]" />
                <span>Use Camera &amp; Office GPS Geofence Verification (Optional)</span>
              </label>

              {useGeoCamera && (
                <div className="rounded-2xl border border-[#CFC6B8] bg-[#FAF7F2] p-3 flex flex-col sm:flex-row items-center gap-4 animate-scale-in">
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-40 h-28 rounded-xl bg-[#11221A] object-cover"
                  />
                  <div className="text-xs space-y-1 text-[#526059]">
                    <p className="font-extrabold text-[#11221A] flex items-center gap-1.5">
                      <FiMapPin className="text-[#1B4332]" /> Office Geofence Check
                    </p>
                    <p>
                      Target: {rules.officeLat}, {rules.officeLng} (Radius:{" "}
                      {rules.officeRadiusMeters}m)
                    </p>
                    <p>No photo is stored — only attendance verification result.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            {!todayRecord ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleCheckIn}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
              >
                <FiLogIn size={16} />
                {busy ? "Checking In..." : "Check In Now"}
              </button>
            ) : !todayRecord.checkOutTime ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleCheckOut}
                className="inline-flex items-center gap-2 rounded-xl bg-[#9B1C1C] hover:opacity-90 text-white font-bold px-5 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
              >
                <FiLogOut size={16} />
                {busy ? "Checking Out..." : "Check Out Now"}
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#E6F0EB] text-[#1B4332] font-bold px-4 py-2 text-sm">
                <FiCheckCircle size={16} />
                Attendance completed for today
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
