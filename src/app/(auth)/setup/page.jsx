"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  FiBriefcase,
  FiCheckCircle,
  FiLock,
  FiMail,
  FiSettings,
  FiUser,
} from "react-icons/fi";
import { auth, db } from "@/lib/firebase";
import { DEFAULT_ORG_RULES, DEFAULT_QUOTAS } from "@/lib/hcmRules";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function FirstRunSetupPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [alreadySetup, setAlreadySetup] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    companyName: "",
    adminName: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    const verify = async () => {
      try {
        const snap = await getDoc(doc(db, "organization", "config"));
        if (snap.exists() && snap.data().setupCompleted) {
          setAlreadySetup(true);
        }
      } catch (err) {
        console.error("Setup check failed:", err);
      } finally {
        setChecking(false);
      }
    };
    verify();
  }, []);

  const handleSetup = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const company = form.companyName.trim();
      const adminName = form.adminName.trim();
      const email = form.email.trim().toLowerCase();

      const cred = await createUserWithEmailAndPassword(auth, email, form.password);

      await setDoc(doc(db, "organization", "config"), {
        setupCompleted: true,
        rules: {
          ...DEFAULT_ORG_RULES,
          companyName: company,
        },
        quotas: DEFAULT_QUOTAS,
        departments: ["Engineering", "Human Resources", "Operations"],
        designations: ["Software Engineer", "HR Specialist", "Operations Manager"],
        holidays: [],
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, "users", cred.user.uid), {
        name: adminName,
        email,
        companyName: company,
        role: "admin",
        employeeCode: "ADM-001",
        department: "Administration",
        designation: "System Administrator",
        status: "Active",
        isActive: true,
        mustChangePassword: false,
        createdAt: serverTimestamp(),
      });

      await showSuccessAlert(
        "Workspace Initialized",
        `${company} is ready! Redirecting to Admin Portal.`
      );
      router.push("/admin");
    } catch (err) {
      await showErrorAlert(
        "Setup Failed",
        err.message || "Could not complete company setup."
      );
    } finally {
      setSaving(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F1EA] text-[#11221A] gap-3">
        <div className="h-9 w-9 rounded-full border-4 border-[#DFD7CA] border-t-[#1B4332] animate-spin" />
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#1B4332]">
          Checking setup status...
        </p>
      </div>
    );
  }

  if (alreadySetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top,_#E6F0EB_0%,_#F5F1EA_55%,_#EFE9DD_100%)] text-[#11221A] px-4">
        <div className="w-full max-w-md rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-8 text-center shadow-[0_20px_50px_-24px_rgba(27,67,50,0.28)] animate-fade-up">
          <Image
            src="/assets/hcm-logo.svg"
            alt="HCM Lite Logo"
            width={52}
            height={52}
            className="mx-auto rounded-2xl shadow-sm mb-3"
          />
          <FiCheckCircle size={34} className="mx-auto text-[#1B4332] mb-2" />
          <h1 className="text-xl font-extrabold">Company Already Configured</h1>
          <p className="text-sm text-[#526059] font-medium mt-2 mb-5">
            First-run setup has already been completed. Please sign in to continue.
          </p>
          <Link
            href="/login"
            className="inline-block rounded-xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white font-bold px-6 py-2.5 text-sm shadow-sm"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top,_#E6F0EB_0%,_#F5F1EA_55%,_#EFE9DD_100%)] text-[#11221A] px-4 py-10">
      <div className="w-full max-w-md space-y-4 animate-fade-up">
        <div className="rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-8 shadow-[0_20px_50px_-24px_rgba(27,67,50,0.28)]">
          <div className="flex flex-col items-center text-center mb-6">
            <Image
              src="/assets/hcm-logo.svg"
              alt="HCM Lite Logo"
              width={56}
              height={56}
              priority
              className="rounded-2xl shadow-sm mb-3"
            />
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest px-3 py-0.5 rounded-full bg-[#E6F0EB] text-[#1B4332] mb-2">
              <FiSettings size={11} /> First-Run Setup (M1)
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight">Initialize HCM Lite</h1>
            <p className="text-sm font-medium text-[#526059] mt-1">
              Set up your company profile and create the primary Admin account
            </p>
          </div>

          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold mb-1.5">
                Company Name *
              </label>
              <div className="relative">
                <FiBriefcase size={16} className="absolute left-3.5 top-3 text-[#6E7C74]" />
                <input
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="e.g. Zaitoon Tech Labs"
                  className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332] focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#1B4332]/15 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1.5">
                Admin Full Name *
              </label>
              <div className="relative">
                <FiUser size={16} className="absolute left-3.5 top-3 text-[#6E7C74]" />
                <input
                  type="text"
                  required
                  value={form.adminName}
                  onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                  placeholder="e.g. Muhammad Ali"
                  className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332] focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#1B4332]/15 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1.5">
                Admin Email *
              </label>
              <div className="relative">
                <FiMail size={16} className="absolute left-3.5 top-3 text-[#6E7C74]" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="admin@company.com"
                  className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332] focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#1B4332]/15 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1.5">
                Admin Password (min. 6 characters) *
              </label>
              <div className="relative">
                <FiLock size={16} className="absolute left-3.5 top-3 text-[#6E7C74]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create a secure password"
                  className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332] focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#1B4332]/15 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] hover:opacity-95 text-white font-bold py-3 text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              {saving ? "Creating Workspace..." : "Complete Setup & Launch"}
            </button>
          </form>

          <p className="text-center text-sm font-medium text-[#526059] mt-5">
            Already set up?{" "}
            <Link href="/login" className="font-bold text-[#1B4332] underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
