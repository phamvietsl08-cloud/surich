"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, KeyRound, ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!account.trim() || !password) {
      toast("Please enter Super Admin email and password.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account: account.trim(),
          password,
          portal: "superadmin",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Sign in failed.", "error");
        setLoading(false);
        return;
      }
      toast("Platform controls unlocked.", "success");
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      toast("Network error. Please try again.", "error");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-100">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200/80">
        {/* Indigo Header */}
        <div className="bg-indigo-600 px-8 py-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white p-1 shadow-lg ring-2 ring-indigo-300/60 flex items-center justify-center overflow-hidden">
            <img
              src="/images/logos/surich-english.jpg"
              alt="Surich English"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <h1 className="text-2xl font-bold text-white">Surich English Super Admin</h1>
          <p className="text-sm text-indigo-100 mt-1">
            Authorized access only. Enter platform credentials.
          </p>
        </div>

        {/* Form */}
        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="sa-email"
                className="block text-sm font-bold text-slate-700 mb-2"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="sa-email"
                  type="email"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder="name@platform.com"
                  autoComplete="username"
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 transition-all text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="sa-password"
                className="block text-sm font-bold text-slate-700 mb-2"
              >
                Security Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="sa-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 transition-all text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                "Unlock Platform Controls"
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Student Sign In</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setAccount("superadmin@littlek.edu");
                setPassword("super123");
              }}
              className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Fill Demo Super Admin</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
