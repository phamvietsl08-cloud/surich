"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, KeyRound, ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function AdminLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!account.trim() || !password) {
      toast("Please enter your admin account and password.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account: account.trim(), password, portal: "admin" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Sign in failed.", "error");
        setLoading(false);
        return;
      }
      toast("Welcome to the Teacher Dashboard!", "success");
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
        {/* Dark Charcoal Header */}
        <div className="bg-slate-900 px-8 py-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white p-1 shadow-lg ring-2 ring-slate-700 flex items-center justify-center overflow-hidden">
            <img
              src="/images/logos/surich-english.jpg"
              alt="Surich English"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <h1 className="text-2xl font-bold text-white">Surich English Admin</h1>
          <p className="text-sm text-slate-400 mt-1">
            Sign in to access your administrative dashboard
          </p>
        </div>

        {/* Form Body */}
        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="admin-account"
                className="block text-sm font-bold text-slate-700 mb-2"
              >
                Admin Account / Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-account"
                  type="text"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder="Enter email or account ID"
                  autoComplete="username"
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-800 transition-all text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-bold text-slate-700 mb-2"
              >
                Security Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-800 transition-all text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Enter Dashboard"}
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
                setAccount("teacher@littlebees.edu");
                setPassword("admin123");
              }}
              className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Fill Demo Teacher</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
