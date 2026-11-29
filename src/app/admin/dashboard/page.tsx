import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ appId?: string }>;
}) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "SUPERADMIN")) {
    redirect("/admin");
  }

  const sp = await searchParams;

  return (
    <AdminDashboardClient
      user={{
        displayName: session.displayName,
        role: session.role,
      }}
      initialAppId={sp.appId || session.appId || undefined}
    />
  );
}
