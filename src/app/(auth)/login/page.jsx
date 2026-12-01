"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  FiBriefcase,
  FiEye,
  FiEyeOff,
  FiLock,
  FiLogIn,
  FiMail,
} from "react-icons/fi";
import { auth, db } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function LoginPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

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
        await showErrorAlert(
          "Profile Missing",
          "User profile not found in database."
        );
        setLoading(false);
        return;
      }

      const data = snap.data();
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
    <div className="min-h-screen flex items-center justify-center bg-[#F5F1EA] text-[#11221A] px-4 py-8">
      <div className="w-full max-w-md rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-8 shadow-sm">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-12 w-12 rounded-2xl bg-[#1B4332] text-white flex items-center justify-center mb-3 shadow-sm">
            <FiBriefcase size={22} />
          </div>
          <h1 className="text-2xl font-extrabold text-[#11221A]">
            HCM Lite Portal
          </h1>
          <p className="text-sm font-medium text-[#526059] mt-1">
            Sign in to access your role-specific workplace dashboard
          </p>
        </div>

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
                className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-extrabold text-[#11221A]">
                Password *
              </label>
              <span className="text-xs font-bold text-[#1B4332]">
                Role Auto-Routed
              </span>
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
                placeholder="••••••"
                className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-10 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3.5 top-3 text-[#526059] hover:text-[#11221A] cursor-pointer"
              >
                {showPass ? <FiEyeOff size={17} /> : <FiEye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold py-3 text-sm transition cursor-pointer disabled:opacity-60"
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
    </div>
  );
}