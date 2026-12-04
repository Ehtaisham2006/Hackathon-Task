"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { FiArrowLeft, FiKey, FiMail, FiSend } from "react-icons/fi";
import { auth } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, email.trim());
      await showSuccessAlert(
        "Reset Link Sent",
        `Check ${email.trim()} for instructions to reset your password.`
      );
      setEmail("");
    } catch (err) {
      await showErrorAlert(
        "Reset Failed",
        err.message || "Could not send password reset email."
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
              <FiKey size={11} /> Account Recovery
            </span>
            <h1 className="text-2xl font-extrabold text-[#11221A] tracking-tight">
              Reset Password
            </h1>
            <p className="text-sm font-medium text-[#526059] mt-1">
              Enter your work email address and we&apos;ll send you a password reset link
            </p>
          </div>

          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-[#11221A] mb-1.5">
                Registered Email Address *
              </label>
              <div className="relative">
                <FiMail
                  size={16}
                  className="absolute left-3.5 top-3 text-[#6E7C74]"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-10 pr-4 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332] focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#1B4332]/15 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] hover:opacity-95 text-white font-bold py-3 text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <FiSend size={16} />
              {loading ? "Sending Link..." : "Send Password Reset Link"}
            </button>
          </form>

          <div className="text-center mt-5">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1B4332] hover:underline"
            >
              <FiArrowLeft size={15} />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
