"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  FiEye,
  FiEyeOff,
  FiLock,
  FiLogIn,
  FiMail,
  FiSettings,
  FiShield,
} from "react-icons/fi";
import { auth, db } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function LoginPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  useEffect(() => {
    const checkSetup = async () => {
      try {
        const snap = await getDoc(doc(db, "organization", "config"));
        if (!snap.exists() || !snap.data().setupCompleted) {
          setNeedsSetup(true);
        }
      } catch (err) {
        console.error("Setup check error:", err);
      }
    };
    checkSetup();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        form.email.trim(),
        form.password
      );
      const snap = await getDoc(doc(db, "users", cred.user.uid));

      if (!snap.exists()) {
        await signOut(auth);
        await showErrorAlert(
          "Profile Missing",
          "User profile not found in database."
        );
        setLoading(false);
        return;
      }

      const data = snap.data();
      if (data.isActive === false) {
        await signOut(auth);
        await showErrorAlert(
          "Account Deactivated",
          "Your account has been deactivated by Admin. Contact HR or Admin."
        );
        setLoading(false);
        return;
      }

      const role = data.role || "employee";
      const displayName = data.name || cred.user.email;

      await showSuccessAlert(
        "Welcome Back",
        `Signed in as ${displayName} (${role.toUpperCase()}).`
      );
      router.push(`/${role}`);
    } catch (err) {
      await showErrorAlert(
        "Login Failed",
        err.message || "Invalid email or password."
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
              <FiShield size={11} /> Role-Based Workforce Suite
            </span>
            <h1 className="text-2xl font-extrabold text-[#11221A] tracking-tight">
              HCM Lite Portal
            </h1>
            <p className="text-sm font-medium text-[#526059] mt-1">
              Sign in to access your role-specific workplace dashboard
            </p>
          </div>

          {needsSetup && (
            <Link
              href="/setup"
              className="mb-5 flex items-center justify-between gap-2 rounded-2xl bg-[#E6F0EB] border border-[#1B4332]/20 px-4 py-3 text-xs font-bold text-[#1B4332] hover:bg-[#d8e8e0] transition"
            >
              <span className="flex items-center gap-2">
                <FiSettings size={15} />
                Fresh install? Complete First-Run Company Setup
              </span>
              <span className="underline shrink-0">Setup →</span>
            </Link>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-extrabold text-[#11221A]">
                  Password *
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-bold text-[#1B4332] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <FiLock
                  size={16}
                  className="absolute left-3.5 top-3 text-[#6E7C74]"
                />
                <input
                  type={showPass ? "text" : "password"}
                  name="password"
                  required
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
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
              <FiLogIn size={17} />
              {loading ? "Signing In..." : "Sign In to Dashboard"}
            </button>
          </form>

          <p className="text-center text-sm font-medium text-[#526059] mt-5">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="font-bold text-[#1B4332] underline">
              Sign up as Employee or HR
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
