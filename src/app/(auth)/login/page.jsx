"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { auth, db } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const snap = await getDoc(doc(db, "users", cred.user.uid));
      const role = snap.exists() ? snap.data().role : null;

      if (role === "admin" || role === "hr" || role === "employee") {
        router.push(`/${role}`);
      } else {
        setError("Role not assigned to this account.");
      }
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F1EA] text-[#11221A] px-4 py-8">
      <div className="w-full max-w-md rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-8 shadow-sm">
        <span className="inline-block text-xs font-extrabold uppercase px-3 py-1 rounded-full bg-[#E6F0EB] text-[#1B4332] mb-3">
          HCM Lite Portal
        </span>
        <h1 className="text-2xl font-extrabold text-[#11221A]">Sign In</h1>
        <p className="text-sm font-medium text-[#526059] mt-1 mb-6">
          Sign in with your account credentials.
        </p>

        {error && (
          <div className="mb-4 rounded-xl bg-[#FCE8E6] border border-[#F5C2BD] px-4 py-2 text-sm font-semibold text-[#9B1C1C]">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#11221A] mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email here.."
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#11221A] mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-4 py-2.5 pr-10 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-3 text-[#11221A]"
              >
                {showPass ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold py-3 text-sm transition cursor-pointer disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-sm font-medium text-[#526059] mt-5">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-bold text-[#11221A] underline">
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}