import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "SUPERADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const appId =
      session.role === "SUPERADMIN" && body.appId ? String(body.appId) : session.appId;

    if (!appId) {
      return NextResponse.json({ error: "Classroom ID is required." }, { status: 400 });
    }

    const accountId = String(body.accountId ?? "").trim();
    const displayName = String(body.displayName ?? "").trim() || accountId;
    const emailRaw = String(body.email ?? "").trim();
    const email = emailRaw ? emailRaw.toLowerCase() : null;
    const password = String(body.password ?? "");

    if (!accountId || password.length < 4) {
      return NextResponse.json(
        { error: "Account ID and password (min 4 characters) are required." },
        { status: 400 }
      );
    }

    const duplicate = await prisma.user.findFirst({
      where: {
        OR: [{ accountId }, ...(email ? [{ email }] : [])],
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: "An account with this ID or email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const student = await prisma.user.create({
      data: {
        accountId,
        email,
        displayName,
        passwordHash,
        role: "STUDENT",
        appId,
      },
      select: {
        id: true,
        accountId: true,
        email: true,
        displayName: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ student }, { status: 201 });
  } catch (err) {
    console.error("Create student error:", err);
    return NextResponse.json({ error: "Failed to create student." }, { status: 500 });
  }
}
