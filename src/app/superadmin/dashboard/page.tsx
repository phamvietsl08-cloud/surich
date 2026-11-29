import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SuperAdminDashboardClient } from "@/components/admin/SuperAdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function SuperAdminDashboardPage() {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    redirect("/superadmin");
  }

  return (
    <SuperAdminDashboardClient
      user={{
        id: session.userId,
        displayName: session.displayName,
      }}
    />
  );
}
