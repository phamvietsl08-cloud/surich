import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const account = String(body.account ?? "").trim();
    const password = String(body.password ?? "");
    const portal = String(body.portal ?? "student") as
      | "student"
      | "admin"
      | "superadmin";

    if (!account || !password) {
      return NextResponse.json(
        { error: "Please enter both account/email and password." },
        { status: 400 }
      );
    }

    const lowered = account.toLowerCase();
    const users = await prisma.user.findMany({
      where: {
        OR: [{ accountId: account }, { email: account }, { accountId: lowered }, { email: lowered }],
      },
      include: { app: true },
    });

    const user = users[0];
    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Invalid account credentials." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid account credentials." },
        { status: 401 }
      );
    }

    // Role checks per portal
    if (portal === "superadmin" && user.role !== "SUPERADMIN") {
      return NextResponse.json(
        { error: "Authorized Super Admin credentials required." },
        { status: 403 }
      );
    }
    if (portal === "admin" && user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
      return NextResponse.json(
        { error: "Teacher or Admin credentials required." },
        { status: 403 }
      );
    }
    if (portal === "student" && user.role !== "STUDENT") {
      // Gently guide teachers/superadmins if they log in at /
      if (user.role === "ADMIN") {
        return NextResponse.json(
          { error: "This is a Teacher account. Please use Teacher Login below." },
          { status: 403 }
        );
      }
      if (user.role === "SUPERADMIN") {
        return NextResponse.json(
          { error: "This is a Platform Admin account. Please use Platform Admin below." },
          { status: 403 }
        );
      }
    }

    if (user.role !== "SUPERADMIN" && (!user.app || !user.app.isActive)) {
      return NextResponse.json(
        { error: "Your school classroom is currently inactive." },
        { status: 403 }
      );
    }

    await setSessionCookie({
      userId: user.id,
      accountId: user.accountId,
      displayName: user.displayName,
      role: user.role as "STUDENT" | "ADMIN" | "SUPERADMIN",
      appId: user.appId,
      appSlug: user.app?.slug ?? null,
    });

    let redirectTo = "/";
    if (user.role === "SUPERADMIN" && portal === "superadmin") {
      redirectTo = "/superadmin/dashboard";
    } else if (user.role === "ADMIN" || (user.role === "SUPERADMIN" && portal === "admin")) {
      redirectTo = "/admin/dashboard";
    } else if (user.app?.slug) {
      redirectTo = `/${user.app.slug}`;
    }

    return NextResponse.json({
      user: {
        id: user.id,
        accountId: user.accountId,
        displayName: user.displayName,
        role: user.role,
        appSlug: user.app?.slug ?? null,
      },
      redirectTo,
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
