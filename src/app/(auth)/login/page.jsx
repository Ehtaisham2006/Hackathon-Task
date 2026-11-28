"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { auth, db } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const snap = await getDoc(doc(db, "users", cred.user.uid));
      const role = snap.exists() ? snap.data().role : null;

      if (role === "admin") router.push("/dashboard/admin");
      else if (role === "hr") router.push("/dashboard/hr");
      else if (role === "employee") router.push("/dashboard/employee");
      else setError("No role assigned to this account.");
    } catch {
      setError("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F1EA] text-[#14261E] px-4">
      <div className="w-full max-w-md bg-[#FFFDF9] border border-[#DFD7CA] rounded-3xl p-8 shadow-md">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#1B4332] bg-[#E6F0EB] px-3 py-1 rounded-full">
          HCM Lite Portal
        </span>
        <h1 className="text-3xl font-extrabold text-[#11221A] mt-3">Sign In</h1>
        <p className="text-sm font-medium text-[#526059] mt-1 mb-6">
          Sign in with your account credentials.
        </p>

        {error && (
          <div className="mb-4 rounded-xl bg-[#FCE8E6] border border-[#F5C2BD] px-4 py-2.5 text-sm font-semibold text-[#9B1C1C]">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-bold mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] pl-4 pr-11 py-2.5 text-sm font-semibold outline-none focus:border-[#1B4332]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#46544D] hover:text-[#1B4332] cursor-pointer"
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#1B4332] hover:bg-[#133124] text-white font-bold py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}