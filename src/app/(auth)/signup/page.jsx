"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  FiEye,
  FiEyeOff,
  FiInfo,
  FiLock,
  FiMail,
  FiShield,
  FiUser,
  FiUserPlus,
} from "react-icons/fi";
import { auth, db } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function SignupPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "employee",
    password: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const cleanName = form.name.trim();
      const cred = await createUserWithEmailAndPassword(
        auth,
        form.email.trim(),
        form.password
      );

      await setDoc(doc(db, "users", cred.user.uid), {
        name: cleanName,
        email: form.email.trim().toLowerCase(),
        companyName: "HCM Lite",
        role: form.role,
        employeeCode: `${form.role === "hr" ? "HR" : "EMP"}-${String(Date.now()).slice(-4)}`,
        department: form.role === "hr" ? "Human Resources" : "Engineering",
        designation: form.role === "hr" ? "HR Specialist" : "Software Engineer",
        joiningDate: new Date().toISOString().slice(0, 10),
        basicSalary: 50000,
        status: "Active",
        isActive: true,
        mustChangePassword: false,
        createdAt: serverTimestamp(),
      });

      await showSuccessAlert(
        "Account Created",
        `Welcome ${cleanName}! Redirecting to your workspace.`
      );
      router.push(`/${form.role}`);
    } catch (err) {
      await showErrorAlert(
        "Signup Failed",
        err.message || "Unable to create account."
      );
    } finally {
      setLoading(false);
    }
  };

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
              <FiShield size={11} /> Self-Service Onboarding
            </span>
            <h1 className="text-2xl font-extrabold text-[#11221A] tracking-tight">
              Create Account
            </h1>
            <p className="text-sm font-medium text-[#526059] mt-1">
              Join HCM Lite as an Employee or HR Specialist
            </p>
          </div>

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-[#11221A] mb-1.5">
                Full Legal Name *
              </label>
              <div className="relative">
                <FiUser
                  size={16}
                  className="absolute left-3.5 top-3 text-[#6E7C74]"
                />
                <input
                  type="text"
                  name="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Tariq Mehmood"
                  className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332] focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#1B4332]/15 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#11221A] mb-1.5">
                Work Email Address *
              </label>
              <div className="relative">
                <FiMail
                  size={16}
                  className="absolute left-3.5 top-3 text-[#6E7C74]"
                />
                <input
                  type="email"
                  name="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332] focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#1B4332]/15 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#11221A] mb-1.5">
                Account Role *
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, role: "employee" })}
                  className={`rounded-xl py-2.5 text-sm font-bold border transition cursor-pointer ${
                    form.role === "employee"
                      ? "bg-[#E6F0EB] border-[#1B4332] text-[#1B4332] shadow-xs"
                      : "bg-[#FAF7F2] border-[#CFC6B8] text-[#526059] hover:text-[#11221A]"
                  }`}
                >
                  Employee
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, role: "hr" })}
                  className={`rounded-xl py-2.5 text-sm font-bold border transition cursor-pointer ${
                    form.role === "hr"
                      ? "bg-[#E6F0EB] border-[#1B4332] text-[#1B4332] shadow-xs"
                      : "bg-[#FAF7F2] border-[#CFC6B8] text-[#526059] hover:text-[#11221A]"
                  }`}
                >
                  HR Specialist
                </button>
              </div>
              <p className="flex items-start gap-1.5 text-[11px] font-medium text-[#526059] mt-2 leading-relaxed">
                <FiInfo size={14} className="shrink-0 mt-0.5 text-[#1B4332]" />
                <span>
                  Admin accounts are strictly provisioned by system architects and
                  cannot be registered publicly.
                </span>
              </p>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#11221A] mb-1.5">
                Password (min. 6 characters) *
              </label>
              <div className="relative">
                <FiLock
                  size={16}
                  className="absolute left-3.5 top-3 text-[#6E7C74]"
                />
                <input
                  type={showPass ? "text" : "password"}
                  name="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a secure password"
                  className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-10 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332] focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#1B4332]/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-3 text-[#526059] hover:text-[#11221A] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <FiEyeOff size={17} /> : <FiEye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] hover:opacity-95 text-white font-bold py-3 text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <FiUserPlus size={17} />
              {loading ? "Creating Account..." : "Create My Account"}
            </button>
          </form>

          <p className="text-center text-sm font-medium text-[#526059] mt-5">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-[#1B4332] underline">
              Sign In
            </Link>
          </p>
        </div>

        <p className="text-center text-[11px] font-bold text-[#526059] tracking-wide">
          HCM Lite • M1 Auth • M2 Org • M3 Staff • M4 Attendance
        </p>
      </div>
    </div>
  );
}
