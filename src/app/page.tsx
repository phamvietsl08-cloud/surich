"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Lock,
  ArrowRight,
  ShieldCheck,
  HelpCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function StudentLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!account.trim() || !password) {
      toast("Please enter your account ID/email and password.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account: account.trim(), password, portal: "student" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Sign in failed.", "error");
        setLoading(false);
        return;
      }
      toast(`Welcome back, ${data.user.displayName}!`, "success");
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      toast("Network error. Please try again.", "error");
      setLoading(false);
    }
  }

  function fillDemo() {
    setAccount("demolittlek");
    setPassword("123456");
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500">
      {/* Brand Header */}
      <div className="text-center mb-7">
        <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-white p-1.5 shadow-xl ring-4 ring-white/30 flex items-center justify-center overflow-hidden">
          <img
            src="/images/logos/surich-english.jpg"
            alt="Surich English"
            className="w-full h-full object-contain rounded-full"
          />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
          Surich English
        </h1>
        <p className="text-white/90 text-base mt-1.5 font-normal">
          Your Path to Success — Interactive AI-powered English learning portal
        </p>
      </div>

      {/* Sign In Card */}
      <div className="w-full max-w-md rounded-3xl bg-white/95 backdrop-blur-sm shadow-2xl overflow-hidden border border-white/50">
        <div className="p-8 pb-7">
          <div className="text-center mb-7">
            <h2 className="text-2xl font-bold text-slate-900">Student Sign In</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your account details to access your lessons
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="account"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2"
              >
                Account ID or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="account"
                  type="text"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder="Enter your number or email"
                  autoComplete="username"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all text-sm"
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
                <>
                  <span>Unlock Journey</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer Links */}
        <div className="bg-slate-50 border-t border-slate-100 px-8 py-4 flex items-center justify-between text-xs font-bold text-slate-600">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 hover:text-indigo-600 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-slate-500" />
            <span>Teacher Login</span>
          </Link>
          <Link
            href="/superadmin"
            className="inline-flex items-center gap-1.5 hover:text-indigo-600 transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-slate-500" />
            <span>Platform Admin</span>
          </Link>
        </div>
      </div>

      {/* Quick Demo Pill */}
      <button
        type="button"
        onClick={fillDemo}
        className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white/95 text-xs font-semibold border border-white/20 transition-all"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-200" />
        <span>Demo Student: demolittlek / 123456 (Click to fill)</span>
      </button>
    </main>
  );
}
