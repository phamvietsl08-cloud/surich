"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Shield,
  Building2,
  Users,
  BookOpen,
  Sparkles,
  Plus,
  ExternalLink,
  Settings,
  Trash2,
  LogOut,
  X,
  Upload,
  Loader2,
  Power,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface ClassroomRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  logoPath: string;
  accentColor: string;
  isActive: boolean;
  lessonCount: number;
  studentCount: number;
  adminCount: number;
}

interface AdminAccountRow {
  id: string;
  accountId: string;
  email: string | null;
  displayName: string;
  role: string;
  isActive: boolean;
  app: { id: string; name: string; slug: string } | null;
}

interface SuperAdminOverview {
  stats: {
    appCount: number;
    studentCount: number;
    adminCount: number;
    lessonCount: number;
    wordCount: number;
  };
  apps: ClassroomRow[];
  admins: AdminAccountRow[];
}

export function SuperAdminDashboardClient({
  user,
}: {
  user: { id: string; displayName: string };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [data, setData] = useState<SuperAdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"apps" | "admins">("apps");

  // Create Classroom Modal
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [appName, setAppName] = useState("");
  const [appSlug, setAppSlug] = useState("");
  const [appTagline, setAppTagline] = useState(
    "Interactive AI-powered English learning portal"
  );
  const [appLogo, setAppLogo] = useState("/images/logos/surich-english.jpg");
  const [savingApp, setSavingApp] = useState(false);

  // Create Admin Modal
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminName, setAdminName] = useState("");
  const [adminAccountId, setAdminAccountId] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("admin123");
  const [adminRole, setAdminRole] = useState<"ADMIN" | "SUPERADMIN">("ADMIN");
  const [adminAppId, setAdminAppId] = useState("");
  const [savingAdmin, setSavingAdmin] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/superadmin/overview");
      if (res.status === 401 || res.status === 403) {
        router.push("/superadmin");
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as SuperAdminOverview;
        setData(json);
        if (!adminAppId && json.apps[0]?.id) {
          setAdminAppId(json.apps[0].id);
        }
      }
    } catch {
      toast("Failed to load platform data.", "error");
    } finally {
      setLoading(false);
    }
  }, [router, toast, adminAppId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/superadmin");
    router.refresh();
  }

  async function handleCreateApp(e: React.FormEvent) {
    e.preventDefault();
    setSavingApp(true);
    try {
      const res = await fetch("/api/superadmin/apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: appName.trim(),
          slug: appSlug.trim(),
          tagline: appTagline.trim(),
          logoPath: appLogo.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not create classroom.", "error");
      } else {
        toast(`Classroom "${json.app.name}" created!`, "success");
        setAppModalOpen(false);
        setAppName("");
        setAppSlug("");
        loadOverview();
      }
    } catch {
      toast("Network error.", "error");
    } finally {
      setSavingApp(false);
    }
  }

  async function handleToggleApp(app: ClassroomRow) {
    const res = await fetch(`/api/superadmin/apps/${app.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !app.isActive }),
    });
    if (res.ok) {
      toast(
        app.isActive
          ? `Classroom "${app.name}" paused.`
          : `Classroom "${app.name}" activated.`,
        "info"
      );
      loadOverview();
    }
  }

  async function handleDeleteApp(app: ClassroomRow) {
    if (
      !confirm(
        `Delete classroom "${app.name}" (/${app.slug}) along with ALL its lessons and students?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/superadmin/apps/${app.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast("Classroom deleted.", "info");
      loadOverview();
    }
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setSavingAdmin(true);
    try {
      const res = await fetch("/api/superadmin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: adminName.trim() || adminAccountId.trim(),
          accountId: adminAccountId.trim(),
          email: adminEmail.trim(),
          password: adminPassword,
          role: adminRole,
          appId: adminRole === "ADMIN" ? adminAppId : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Failed to create admin.", "error");
      } else {
        toast("Admin account created!", "success");
        setAdminModalOpen(false);
        setAdminName("");
        setAdminAccountId("");
        setAdminEmail("");
        setAdminPassword("admin123");
        loadOverview();
      }
    } catch {
      toast("Network error.", "error");
    } finally {
      setSavingAdmin(false);
    }
  }

  async function handleDeleteAdmin(admin: AdminAccountRow) {
    if (!confirm(`Remove admin "${admin.displayName}"?`)) return;
    const res = await fetch(`/api/superadmin/admins/${admin.id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "Could not delete admin.", "error");
    } else {
      toast("Admin removed.", "info");
      loadOverview();
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Indigo Super Admin Header */}
      <header className="bg-indigo-600 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white p-0.5 shadow flex items-center justify-center overflow-hidden">
              <img
                src="/images/logos/surich-english.jpg"
                alt="Surich English"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-200">
                Surich English Platform
              </p>
              <h1 className="text-base sm:text-lg font-extrabold">
                Super Admin Dashboard
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline text-xs font-semibold text-indigo-100 mr-1">
              {user.displayName}
            </span>
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-indigo-500/50 hover:bg-indigo-500 border border-indigo-400/40 text-xs font-bold transition-all"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Classroom CMS</span>
            </Link>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/15 hover:bg-rose-500 text-xs font-bold transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        {loading && !data ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mb-2" />
            <p className="text-sm font-semibold">Loading platform overview...</p>
          </div>
        ) : (
          <>
            {/* Platform KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
              {[
                {
                  label: "Classrooms",
                  value: data?.stats.appCount ?? 0,
                  icon: <Building2 className="w-5 h-5" />,
                  color: "bg-indigo-50 text-indigo-600",
                },
                {
                  label: "Teachers / Admins",
                  value: data?.stats.adminCount ?? 0,
                  icon: <Shield className="w-5 h-5" />,
                  color: "bg-violet-50 text-violet-600",
                },
                {
                  label: "Total Students",
                  value: data?.stats.studentCount ?? 0,
                  icon: <Users className="w-5 h-5" />,
                  color: "bg-sky-50 text-sky-600",
                },
                {
                  label: "Total Lessons",
                  value: data?.stats.lessonCount ?? 0,
                  icon: <BookOpen className="w-5 h-5" />,
                  color: "bg-emerald-50 text-emerald-600",
                },
                {
                  label: "Total Words",
                  value: data?.stats.wordCount ?? 0,
                  icon: <Sparkles className="w-5 h-5" />,
                  color: "bg-amber-50 text-amber-600",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-3xl bg-white p-5 border border-slate-200/70 shadow-sm"
                >
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${stat.color}`}
                  >
                    {stat.icon}
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {stat.label}
                  </p>
                  <p className="text-3xl font-black text-slate-900 mt-0.5">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Tabs & Create Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="inline-flex rounded-2xl bg-white p-1.5 border border-slate-200 shadow-sm self-start">
                <button
                  onClick={() => setTab("apps")}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${
                    tab === "apps"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Classrooms ({data?.apps.length ?? 0})
                </button>
                <button
                  onClick={() => setTab("admins")}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${
                    tab === "admins"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Admin Accounts ({data?.admins.length ?? 0})
                </button>
              </div>

              {tab === "apps" ? (
                <button
                  onClick={() => setAppModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-500/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Classroom</span>
                </button>
              ) : (
                <button
                  onClick={() => setAdminModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-500/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Teacher / Admin</span>
                </button>
              )}
            </div>

            {/* Classrooms Grid */}
            {tab === "apps" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {data?.apps.map((app) => (
                  <div
                    key={app.id}
                    className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={app.logoPath}
                            alt={app.name}
                            className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 p-1.5 object-contain"
                          />
                          <div>
                            <h3 className="text-xl font-extrabold text-slate-900">
                              {app.name}
                            </h3>
                            <p className="text-xs font-bold text-indigo-600">
                              /{app.slug}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            app.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {app.isActive ? "Active" : "Paused"}
                        </span>
                      </div>

                      <p className="text-sm text-slate-500 mb-5">{app.tagline}</p>

                      <div className="grid grid-cols-3 gap-2.5 mb-5">
                        <div className="rounded-2xl bg-slate-50 p-3 text-center">
                          <p className="text-lg font-black text-slate-800">
                            {app.lessonCount}
                          </p>
                          <p className="text-[11px] font-bold text-slate-400 uppercase">
                            Lessons
                          </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-3 text-center">
                          <p className="text-lg font-black text-slate-800">
                            {app.studentCount}
                          </p>
                          <p className="text-[11px] font-bold text-slate-400 uppercase">
                            Students
                          </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-3 text-center">
                          <p className="text-lg font-black text-slate-800">
                            {app.adminCount}
                          </p>
                          <p className="text-[11px] font-bold text-slate-400 uppercase">
                            Teachers
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/${app.slug}`}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </Link>
                        <Link
                          href={`/admin/dashboard?appId=${app.id}`}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </Link>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleToggleApp(app)}
                          className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                          title={app.isActive ? "Pause Classroom" : "Activate Classroom"}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteApp(app)}
                          className="p-2 rounded-xl hover:bg-rose-50 text-slate-500 hover:text-rose-600"
                          title="Delete Classroom"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Admin Accounts Table */}
            {tab === "admins" && (
              <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-100 text-xs uppercase font-bold text-slate-500">
                      <tr>
                        <th className="py-3.5 px-5">Name</th>
                        <th className="py-3.5 px-5">Account ID / Email</th>
                        <th className="py-3.5 px-5">Role</th>
                        <th className="py-3.5 px-5">Assigned Classroom</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data?.admins.map((admin) => (
                        <tr key={admin.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-5 font-bold text-slate-900">
                            {admin.displayName}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="font-semibold text-slate-700">
                              {admin.accountId}
                            </div>
                            {admin.email && (
                              <div className="text-xs text-slate-400">
                                {admin.email}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                admin.role === "SUPERADMIN"
                                  ? "bg-indigo-50 text-indigo-700"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {admin.role}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-slate-600 font-semibold">
                            {admin.app
                              ? `${admin.app.name} (/${admin.app.slug})`
                              : "All Platform"}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            {admin.id !== user.id && (
                              <button
                                onClick={() => handleDeleteAdmin(admin)}
                                className="p-2 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                                title="Delete Admin"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Create Classroom Modal */}
      {appModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-pop-in">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                Create School Classroom
              </h2>
              <button
                onClick={() => setAppModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateApp} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Classroom Name *
                </label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAppName(val);
                    setAppSlug(
                      val
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, "")
                    );
                  }}
                  placeholder="e.g., Happy Stars"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  URL Slug *
                </label>
                <div className="flex items-center">
                  <span className="h-11 px-3 rounded-l-xl bg-slate-100 border border-r-0 border-slate-200 text-slate-500 text-sm flex items-center font-bold">
                    /
                  </span>
                  <input
                    type="text"
                    value={appSlug}
                    onChange={(e) => setAppSlug(e.target.value)}
                    placeholder="happy-stars"
                    className="flex-1 h-11 px-3.5 rounded-r-xl bg-slate-50 border border-slate-200 text-sm"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Tagline
                </label>
                <input
                  type="text"
                  value={appTagline}
                  onChange={(e) => setAppTagline(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Logo URL / Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={appLogo}
                    onChange={(e) => setAppLogo(e.target.value)}
                    className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  />
                  <label className="h-11 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const fd = new FormData();
                        fd.append("file", file);
                        const res = await fetch("/api/upload", {
                          method: "POST",
                          body: fd,
                        });
                        const json = await res.json();
                        if (res.ok && json.url) {
                          setAppLogo(json.url);
                          toast("Logo uploaded!", "success");
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAppModalOpen(false)}
                  className="h-11 px-5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingApp}
                  className="h-11 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {savingApp && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Create Classroom</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Admin Modal */}
      {adminModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-pop-in">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                Add Teacher / Admin
              </h2>
              <button
                onClick={() => setAdminModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAdmin} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Display Name *
                </label>
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="e.g., Ms. Linh"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Account ID *
                </label>
                <input
                  type="text"
                  value={adminAccountId}
                  onChange={(e) => setAdminAccountId(e.target.value)}
                  placeholder="e.g., teacher_linh"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="linh@school.edu"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Password *
                </label>
                <input
                  type="text"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  required
                  minLength={4}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Role
                  </label>
                  <select
                    value={adminRole}
                    onChange={(e) =>
                      setAdminRole(e.target.value as "ADMIN" | "SUPERADMIN")
                    }
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold"
                  >
                    <option value="ADMIN">Teacher / Admin</option>
                    <option value="SUPERADMIN">Super Admin</option>
                  </select>
                </div>
                {adminRole === "ADMIN" && (
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Classroom
                    </label>
                    <select
                      value={adminAppId}
                      onChange={(e) => setAdminAppId(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold"
                      required
                    >
                      {data?.apps.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="h-11 px-5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAdmin}
                  className="h-11 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {savingAdmin && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
