import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const accountId = String(body.accountId ?? "").trim();
    const displayName = String(body.displayName ?? "").trim() || accountId;
    const emailRaw = String(body.email ?? "").trim();
    const email = emailRaw ? emailRaw.toLowerCase() : null;
    const password = String(body.password ?? "");
    const role = body.role === "SUPERADMIN" ? "SUPERADMIN" : "ADMIN";
    const appId = role === "ADMIN" ? String(body.appId ?? "").trim() || null : null;

    if (!accountId || password.length < 4) {
      return NextResponse.json(
        { error: "Account ID and password (min 4 characters) are required." },
        { status: 400 }
      );
    }

    if (role === "ADMIN" && !appId) {
      return NextResponse.json(
        { error: "Please assign a classroom for this Teacher/Admin." },
        { status: 400 }
      );
    }

    const dup = await prisma.user.findFirst({
      where: { OR: [{ accountId }, ...(email ? [{ email }] : [])] },
    });
    if (dup) {
      return NextResponse.json(
        { error: "An account with this ID or email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await prisma.user.create({
      data: {
        accountId,
        email,
        displayName,
        passwordHash,
        role,
        appId,
      },
      select: {
        id: true,
        accountId: true,
        email: true,
        displayName: true,
        role: true,
        appId: true,
      },
    });

    return NextResponse.json({ admin }, { status: 201 });
  } catch (err) {
    console.error("Create admin error:", err);
    return NextResponse.json({ error: "Failed to create admin account." }, { status: 500 });
  }
}
