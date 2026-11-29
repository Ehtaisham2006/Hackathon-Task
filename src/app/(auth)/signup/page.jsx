"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { auth, db } from "@/lib/firebase";
import { showErrorAlert, showSuccessAlert } from "@/lib/alerts";

export default function SignupPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    companyName: "",
    name: "",
    email: "",
    password: "",
    role: "admin",
  });

  const handleChange = (e) => {
    setError("");
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (form.role === "admin" || form.role === "hr") {
        const q = query(collection(db, "users"), where("role", "==", form.role));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const msg = `A ${form.role.toUpperCase()} account already exists.`;
          setError(msg);
          await showErrorAlert("Role Unavailable", msg);
          setLoading(false);
          return;
        }
      }

      const cleanName = form.name.trim();
      const cred = await createUserWithEmailAndPassword(
        auth,
        form.email.trim(),
        form.password
      );
      const uid = cred.user.uid;

      await setDoc(doc(db, "users", uid), {
        name: cleanName,
        email: form.email.trim(),
        companyName: form.companyName.trim(),
        role: form.role,
        createdAt: serverTimestamp(),
      });

      await showSuccessAlert(
        "Account Created",
        `Welcome ${cleanName}! Redirecting to ${form.role.toUpperCase()} workspace.`
      );
      router.push(`/${form.role}`);
    } catch (err) {
      const msg = err.message || "Failed to create account.";
      setError(msg);
      await showErrorAlert("Signup Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F1EA] text-[#11221A] px-4 py-8">
      <div className="w-full max-w-md rounded-3xl bg-[#FFFDF9] border border-[#DFD7CA] p-8 shadow-sm">
        <span className="inline-block text-xs font-extrabold uppercase px-3 py-1 rounded-full bg-[#E6F0EB] text-[#1B4332] mb-3">
          Create Account
        </span>
        <h1 className="text-2xl font-extrabold text-[#11221A]">
          Sign Up to Workspace
        </h1>
        <p className="text-sm font-medium text-[#526059] mt-1 mb-6">
          Choose your role and create your account.
        </p>

        {error && (
          <div className="mb-4 rounded-xl bg-[#FCE8E6] border border-[#F5C2BD] px-4 py-2 text-sm font-semibold text-[#9B1C1C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#11221A] mb-1">
              Company Name
            </label>
            <input
              type="text"
              name="companyName"
              required
              value={form.companyName}
              onChange={handleChange}
              placeholder="Perplexity"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#11221A] mb-1">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              required
              value={form.name}
              onChange={handleChange}
              placeholder="Muhammad Ehtaisham Ali"
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#11221A] placeholder:text-[#6E7C74] outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#11221A] mb-1">
              Select Role
            </label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CFC6B8] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#11221A] outline-none focus:border-[#1B4332]"
            >
              <option value="admin" className="text-[#11221A] bg-white">
                Admin
              </option>
              <option value="hr" className="text-[#11221A] bg-white">
                HR
              </option>
              <option value="employee" className="text-[#11221A] bg-white">
                Employee
              </option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#11221A] mb-1">
              Work Email
            </label>
            <input
              type="email"
              name="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="user@company.com"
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
                name="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                placeholder="At least 6 characters"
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
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm font-medium text-[#526059] mt-5">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-[#11221A] underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}