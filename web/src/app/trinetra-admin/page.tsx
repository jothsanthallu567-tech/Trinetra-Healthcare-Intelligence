"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function TrinetraAdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        await supabase.auth.signOut();
        setMessage("Unable to verify your account.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, approval_status")
        .eq("id", user.id)
        .single();

      if (
        profileError ||
        profile?.role !== "admin" ||
        profile?.approval_status !== "approved"
      ) {
        await supabase.auth.signOut();
        setMessage("This account does not have TRINETRA Admin access.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setMessage("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-50 via-white to-emerald-50 px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white/90 p-8 shadow-xl backdrop-blur-xl sm:p-10">
        <div className="mb-8 text-center">
          <img
            src="/brand/trinetra-logo.png"
            alt="TRINETRA Healthcare Intelligence"
            className="mx-auto mb-6 h-20 w-auto object-contain"
          />
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-700">
            Secure Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#153b5b]">
            TRINETRA Admin
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to the Healthcare Intelligence administration portal.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label htmlFor="admin-email" className="mb-2 block text-sm font-semibold text-slate-700">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your admin email"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="flex overflow-hidden rounded-xl border border-slate-300 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="min-w-0 flex-1 px-4 py-3 text-slate-800 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="px-4 text-sm font-semibold text-[#087c78] hover:bg-slate-50"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {message && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#087c78] px-5 py-3.5 font-bold text-white shadow-md transition hover:bg-[#066763] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in to TRINETRA Admin"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs leading-5 text-slate-500">
          Restricted access. Only authorised and approved TRINETRA administrators can sign in.
        </p>
        <div className="mt-5 text-center">
          <Link href="/" className="text-sm font-semibold text-[#087c78] hover:underline">
            Back to TRINETRA Home
          </Link>
        </div>
      </section>
    </main>
  );
}
