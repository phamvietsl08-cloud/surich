"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Users,
  Sparkles,
  TrendingUp,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  LogOut,
  Upload,
  X,
  CheckCircle2,
  Shield,
  Loader2,
  Eye,
  EyeOff,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface WordForm {
  text: string;
  phonetic: string;
  image: string;
}

interface LinkForm {
  label: string;
  url: string;
}

interface AdminLesson {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  sortOrder: number;
  isPublished: boolean;
  words: { id: string; text: string; phonetic: string; image: string }[];
  externalLinks: { id: string; label: string; url: string }[];
}

interface AdminStudent {
  id: string;
  accountId: string;
  email: string | null;
  displayName: string;
  isActive: boolean;
  masteredCount: number;
  totalLessons: number;
  avgProgress: number;
}

interface OverviewData {
  app: {
    id: string;
    slug: string;
    name: string;
    logoPath: string;
  } | null;
  allApps: { id: string; name: string; slug: string }[];
  stats: {
    lessonCount: number;
    wordCount: number;
    studentCount: number;
    avgClassProgress: number;
  };
  lessons: AdminLesson[];
  students: AdminStudent[];
}

export function AdminDashboardClient({
  user,
  initialAppId,
}: {
  user: { displayName: string; role: "ADMIN" | "SUPERADMIN" };
  initialAppId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [selectedAppId, setSelectedAppId] = useState<string | undefined>(
    initialAppId
  );
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"lessons" | "students">("lessons");

  // Lesson modal state
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonSubtitle, setLessonSubtitle] = useState("");
  const [lessonIcon, setLessonIcon] = useState("/images/logos/surich-english.jpg");
  const [lessonSortOrder, setLessonSortOrder] = useState(1);
  const [lessonPublished, setLessonPublished] = useState(true);
  const [lessonWords, setLessonWords] = useState<WordForm[]>([]);
  const [lessonLinks, setLessonLinks] = useState<LinkForm[]>([]);
  const [savingLesson, setSavingLesson] = useState(false);

  // Student modal state
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [studentDisplayName, setStudentDisplayName] = useState("");
  const [studentAccountId, setStudentAccountId] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentPassword, setStudentPassword] = useState("123456");
  const [savingStudent, setSavingStudent] = useState(false);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const url = selectedAppId
        ? `/api/admin/overview?appId=${encodeURIComponent(selectedAppId)}`
        : "/api/admin/overview";
      const res = await fetch(url);
      if (res.status === 401 || res.status === 403) {
        router.push("/admin");
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as OverviewData;
        setData(json);
        if (!selectedAppId && json.app?.id) {
          setSelectedAppId(json.app.id);
        }
      }
    } catch {
      toast("Failed to load classroom dashboard.", "error");
    } finally {
      setLoading(false);
    }
  }, [selectedAppId, router, toast]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  }

  async function uploadImageFile(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "Upload failed.", "error");
      return null;
    }
    toast("Image uploaded!", "success");
    return json.url as string;
  }

  function openCreateLesson() {
    setEditingLessonId(null);
    const nextOrder = (data?.lessons.length ?? 0) + 1;
    setLessonTitle(`Lesson ${nextOrder}`);
    setLessonSubtitle("");
    setLessonIcon(data?.app?.logoPath || "/images/logos/surich-english.jpg");
    setLessonSortOrder(nextOrder);
    setLessonPublished(true);
    setLessonWords([{ text: "", phonetic: "", image: "/images/words/apple.svg" }]);
    setLessonLinks([]);
    setLessonModalOpen(true);
  }

  function openEditLesson(lesson: AdminLesson) {
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonSubtitle(lesson.subtitle);
    setLessonIcon(lesson.icon);
    setLessonSortOrder(lesson.sortOrder);
    setLessonPublished(lesson.isPublished);
    setLessonWords(
      lesson.words.length > 0
        ? lesson.words.map((w) => ({
            text: w.text,
            phonetic: w.phonetic,
            image: w.image,
          }))
        : [{ text: "", phonetic: "", image: "/images/words/apple.svg" }]
    );
    setLessonLinks(
      lesson.externalLinks.map((l) => ({ label: l.label, url: l.url }))
    );
    setLessonModalOpen(true);
  }

  async function handleSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!lessonTitle.trim()) {
      toast("Lesson title is required.", "error");
      return;
    }
    setSavingLesson(true);
    try {
      const payload = {
        appId: data?.app?.id,
        title: lessonTitle.trim(),
        subtitle: lessonSubtitle.trim(),
        icon: lessonIcon.trim(),
        sortOrder: Number(lessonSortOrder) || 1,
        isPublished: lessonPublished,
        words: lessonWords.filter((w) => w.text.trim()),
        externalLinks: lessonLinks.filter((l) => l.url.trim()),
      };

      const url = editingLessonId
        ? `/api/admin/lessons/${editingLessonId}`
        : "/api/admin/lessons";
      const method = editingLessonId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not save lesson.", "error");
      } else {
        toast(
          editingLessonId ? "Lesson updated!" : "Lesson created!",
          "success"
        );
        setLessonModalOpen(false);
        fetchOverview();
      }
    } catch {
      toast("Network error while saving lesson.", "error");
    } finally {
      setSavingLesson(false);
    }
  }

  async function handleDeleteLesson(id: string, title: string) {
    if (!confirm(`Delete "${title}" and all its words/progress?`)) return;
    const res = await fetch(`/api/admin/lessons/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Lesson deleted.", "info");
      fetchOverview();
    } else {
      toast("Failed to delete lesson.", "error");
    }
  }

  async function handleCreateStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!studentAccountId.trim() || studentPassword.length < 4) {
      toast("Account ID and password (min 4 chars) are required.", "error");
      return;
    }
    setSavingStudent(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: data?.app?.id,
          displayName: studentDisplayName.trim() || studentAccountId.trim(),
          accountId: studentAccountId.trim(),
          email: studentEmail.trim(),
          password: studentPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not create student.", "error");
      } else {
        toast("Student account created!", "success");
        setStudentModalOpen(false);
        setStudentDisplayName("");
        setStudentAccountId("");
        setStudentEmail("");
        setStudentPassword("123456");
        fetchOverview();
      }
    } catch {
      toast("Network error.", "error");
    } finally {
      setSavingStudent(false);
    }
  }

  async function handleToggleStudent(student: AdminStudent) {
    const res = await fetch(`/api/admin/students/${student.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !student.isActive }),
    });
    if (res.ok) {
      toast(
        student.isActive ? "Student deactivated." : "Student activated.",
        "info"
      );
      fetchOverview();
    }
  }

  async function handleDeleteStudent(student: AdminStudent) {
    if (!confirm(`Delete student account "${student.displayName}"?`)) return;
    const res = await fetch(`/api/admin/students/${student.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast("Student deleted.", "info");
      fetchOverview();
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Navbar */}
      <header className="bg-slate-900 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {data?.app?.logoPath && (
              <img
                src={data.app.logoPath}
                alt={data.app.name}
                className="w-9 h-9 rounded-xl bg-white p-0.5 object-contain shrink-0"
              />
            )}
            <div className="truncate">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Teacher &amp; Classroom Admin
              </p>
              <h1 className="text-base sm:text-lg font-extrabold truncate">
                {data?.app?.name || "Loading..."}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {user.role === "SUPERADMIN" && data?.allApps && data.allApps.length > 0 && (
              <select
                value={selectedAppId || ""}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="h-9 px-3 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-white focus:outline-none"
              >
                {data.allApps.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} (/{a.slug})
                  </option>
                ))}
              </select>
            )}

            {user.role === "SUPERADMIN" && (
              <Link
                href="/superadmin/dashboard"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold transition-all"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Super Admin</span>
              </Link>
            )}

            {data?.app?.slug && (
              <Link
                href={`/${data.app.slug}`}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Preview Student View</span>
              </Link>
            )}

            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-rose-600 text-xs font-bold transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        {loading && !data ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mb-2" />
            <p className="text-sm font-semibold">Loading classroom data...</p>
          </div>
        ) : (
          <>
            {/* KPI Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="rounded-3xl bg-white p-5 border border-slate-200/70 shadow-sm">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                  <BookOpen className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Total Lessons
                </p>
                <p className="text-3xl font-black text-slate-900 mt-0.5">
                  {data?.stats.lessonCount ?? 0}
                </p>
              </div>
              <div className="rounded-3xl bg-white p-5 border border-slate-200/70 shadow-sm">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                  <Sparkles className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Vocabulary Words
                </p>
                <p className="text-3xl font-black text-slate-900 mt-0.5">
                  {data?.stats.wordCount ?? 0}
                </p>
              </div>
              <div className="rounded-3xl bg-white p-5 border border-slate-200/70 shadow-sm">
                <div className="w-10 h-10 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mb-3">
                  <Users className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Students
                </p>
                <p className="text-3xl font-black text-slate-900 mt-0.5">
                  {data?.stats.studentCount ?? 0}
                </p>
              </div>
              <div className="rounded-3xl bg-white p-5 border border-slate-200/70 shadow-sm">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Avg. Progress
                </p>
                <p className="text-3xl font-black text-slate-900 mt-0.5">
                  {data?.stats.avgClassProgress ?? 0}%
                </p>
              </div>
            </div>

            {/* Section Tabs & Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="inline-flex rounded-2xl bg-white p-1.5 border border-slate-200 shadow-sm self-start">
                <button
                  onClick={() => setActiveTab("lessons")}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${
                    activeTab === "lessons"
                      ? "bg-slate-900 text-white shadow"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Lessons ({data?.lessons.length ?? 0})
                </button>
                <button
                  onClick={() => setActiveTab("students")}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${
                    activeTab === "students"
                      ? "bg-slate-900 text-white shadow"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Students ({data?.students.length ?? 0})
                </button>
              </div>

              {activeTab === "lessons" ? (
                <button
                  onClick={openCreateLesson}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-2xl bg-primary hover:bg-green-600 text-white font-bold text-sm shadow-md shadow-green-500/20 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Lesson</span>
                </button>
              ) : (
                <button
                  onClick={() => setStudentModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-500/20 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Student</span>
                </button>
              )}
            </div>

            {/* Lessons Table */}
            {activeTab === "lessons" && (
              <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-100 text-xs uppercase font-bold text-slate-500">
                      <tr>
                        <th className="py-3.5 px-5">#</th>
                        <th className="py-3.5 px-5">Lesson</th>
                        <th className="py-3.5 px-5">Words</th>
                        <th className="py-3.5 px-5">Extra Links</th>
                        <th className="py-3.5 px-5">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data?.lessons.map((lesson) => (
                        <tr
                          key={lesson.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-5 font-bold text-slate-400">
                            {lesson.sortOrder}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <img
                                src={lesson.icon}
                                alt={lesson.title}
                                className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 object-contain p-1 shrink-0"
                              />
                              <div>
                                <div className="font-bold text-slate-900">
                                  {lesson.title}
                                </div>
                                {lesson.subtitle && (
                                  <div className="text-xs text-slate-400">
                                    {lesson.subtitle}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 font-semibold text-slate-700">
                            {lesson.words.length}{" "}
                            {lesson.words.length === 1 ? "word" : "words"}
                          </td>
                          <td className="py-3.5 px-5 text-slate-500">
                            {lesson.externalLinks.length}{" "}
                            {lesson.externalLinks.length === 1 ? "link" : "links"}
                          </td>
                          <td className="py-3.5 px-5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                                lesson.isPublished
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {lesson.isPublished ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Published
                                </>
                              ) : (
                                "Draft"
                              )}
                            </span>
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                href={`/lessons/${lesson.id}`}
                                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                                title="Preview Lesson"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Link>
                              <button
                                onClick={() => openEditLesson(lesson)}
                                className="p-2 rounded-xl hover:bg-blue-50 text-slate-500 hover:text-blue-600"
                                title="Edit Lesson"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  handleDeleteLesson(lesson.id, lesson.title)
                                }
                                className="p-2 rounded-xl hover:bg-rose-50 text-slate-500 hover:text-rose-600"
                                title="Delete Lesson"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(!data || data.lessons.length === 0) && (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-12 text-center text-slate-400"
                          >
                            No lessons yet. Click &ldquo;New Lesson&rdquo; to create your first one!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Students Table */}
            {activeTab === "students" && (
              <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-100 text-xs uppercase font-bold text-slate-500">
                      <tr>
                        <th className="py-3.5 px-5">Student</th>
                        <th className="py-3.5 px-5">Account ID / Email</th>
                        <th className="py-3.5 px-5">Mastered</th>
                        <th className="py-3.5 px-5">Overall Progress</th>
                        <th className="py-3.5 px-5">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data?.students.map((student) => (
                        <tr
                          key={student.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-5 font-bold text-slate-900">
                            {student.displayName}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="font-semibold text-slate-700">
                              {student.accountId}
                            </div>
                            {student.email && (
                              <div className="text-xs text-slate-400">
                                {student.email}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-5 font-bold text-slate-700">
                            {student.masteredCount} / {student.totalLessons}
                          </td>
                          <td className="py-3.5 px-5 min-w-[160px]">
                            <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-primary"
                                  style={{ width: `${student.avgProgress}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-slate-600 w-9 text-right">
                                {student.avgProgress}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-5">
                            <span
                              className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                                student.isActive
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-rose-50 text-rose-600"
                              }`}
                            >
                              {student.isActive ? "Active" : "Disabled"}
                            </span>
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleToggleStudent(student)}
                                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                                title={
                                  student.isActive
                                    ? "Deactivate Student"
                                    : "Activate Student"
                                }
                              >
                                {student.isActive ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => handleDeleteStudent(student)}
                                className="p-2 rounded-xl hover:bg-rose-50 text-slate-500 hover:text-rose-600"
                                title="Delete Student"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(!data || data.students.length === 0) && (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-12 text-center text-slate-400"
                          >
                            No students enrolled yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Lesson Create / Edit Modal */}
      {lessonModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingLessonId ? "Edit Lesson" : "Create New Lesson"}
              </h2>
              <button
                onClick={() => setLessonModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveLesson}
              className="flex-1 overflow-y-auto p-6 space-y-6"
            >
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Lesson Title *
                  </label>
                  <input
                    type="text"
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="e.g., Lesson 13"
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Topic / Subtitle
                  </label>
                  <input
                    type="text"
                    value={lessonSubtitle}
                    onChange={(e) => setLessonSubtitle(e.target.value)}
                    placeholder="e.g., Farm Animals"
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Lesson Icon URL / Upload
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={lessonIcon}
                      onChange={(e) => setLessonIcon(e.target.value)}
                      className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                    />
                    <label className="h-11 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await uploadImageFile(file);
                          if (url) setLessonIcon(url);
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div className="flex items-end gap-4">
                  <div className="w-24">
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Order
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={lessonSortOrder}
                      onChange={(e) =>
                        setLessonSortOrder(Number(e.target.value) || 1)
                      }
                      className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                    />
                  </div>
                  <label className="flex items-center gap-2 h-11 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={lessonPublished}
                      onChange={(e) => setLessonPublished(e.target.checked)}
                      className="w-4 h-4 rounded accent-green-600"
                    />
                    <span className="text-sm font-bold text-slate-700">
                      Published
                    </span>
                  </label>
                </div>
              </div>

              {/* Words Editor */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-extrabold text-slate-800">
                    Vocabulary Words ({lessonWords.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setLessonWords((prev) => [
                        ...prev,
                        { text: "", phonetic: "", image: "/images/words/star.svg" },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Word</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {lessonWords.map((w, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1.4fr_auto] gap-2 items-center p-3 rounded-2xl bg-slate-50 border border-slate-200/70"
                    >
                      <input
                        type="text"
                        placeholder="Word (e.g. Bird)"
                        value={w.text}
                        onChange={(e) => {
                          const next = [...lessonWords];
                          next[idx] = { ...next[idx], text: e.target.value };
                          setLessonWords(next);
                        }}
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-semibold"
                      />
                      <input
                        type="text"
                        placeholder="IPA (e.g. /bɜːrd/)"
                        value={w.phonetic}
                        onChange={(e) => {
                          const next = [...lessonWords];
                          next[idx] = { ...next[idx], phonetic: e.target.value };
                          setLessonWords(next);
                        }}
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          placeholder="Image URL"
                          value={w.image}
                          onChange={(e) => {
                            const next = [...lessonWords];
                            next[idx] = { ...next[idx], image: e.target.value };
                            setLessonWords(next);
                          }}
                          className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs"
                        />
                        <label className="h-10 w-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer shrink-0">
                          <Upload className="w-4 h-4 text-slate-600" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = await uploadImageFile(file);
                              if (url) {
                                const next = [...lessonWords];
                                next[idx] = { ...next[idx], image: url };
                                setLessonWords(next);
                              }
                            }}
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setLessonWords((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* External Links Editor */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-extrabold text-slate-800">
                    Extra Practice Links ({lessonLinks.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setLessonLinks((prev) => [...prev, { label: "", url: "" }])
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-700 bg-violet-50 px-3 py-1.5 rounded-xl"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Link</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {lessonLinks.map((link, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center p-3 rounded-2xl bg-slate-50 border border-slate-200/70"
                    >
                      <input
                        type="text"
                        placeholder="Instruction (e.g. Xem video 15 phút)"
                        value={link.label}
                        onChange={(e) => {
                          const next = [...lessonLinks];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setLessonLinks(next);
                        }}
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm"
                      />
                      <input
                        type="url"
                        placeholder="https://wordwall.net/..."
                        value={link.url}
                        onChange={(e) => {
                          const next = [...lessonLinks];
                          next[idx] = { ...next[idx], url: e.target.value };
                          setLessonLinks(next);
                        }}
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setLessonLinks((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setLessonModalOpen(false)}
                  className="h-11 px-5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLesson}
                  className="h-11 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {savingLesson && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {editingLessonId ? "Save Changes" : "Create Lesson"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Student Modal */}
      {studentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-pop-in">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                Add New Student
              </h2>
              <button
                onClick={() => setStudentModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStudent} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Display Name *
                </label>
                <input
                  type="text"
                  value={studentDisplayName}
                  onChange={(e) => setStudentDisplayName(e.target.value)}
                  placeholder="e.g., Baby Anna"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Account ID (Login Username) *
                </label>
                <input
                  type="text"
                  value={studentAccountId}
                  onChange={(e) => setStudentAccountId(e.target.value)}
                  placeholder="e.g., anna2026"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Parent Email (Optional)
                </label>
                <input
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                  Password *
                </label>
                <input
                  type="text"
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  required
                  minLength={4}
                />
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="h-11 px-5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="h-11 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {savingStudent && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Create Student</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
