import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const rawSlug = String(body.slug ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");

    const reserved = new Set(["admin", "superadmin", "lessons", "api", "images", "uploads"]);
    if (!name || !rawSlug || reserved.has(rawSlug)) {
      return NextResponse.json(
        { error: "Please provide a valid classroom name and unique URL slug." },
        { status: 400 }
      );
    }

    const exists = await prisma.classroomApp.findUnique({ where: { slug: rawSlug } });
    if (exists) {
      return NextResponse.json(
        { error: `Slug "/${rawSlug}" is already in use.` },
        { status: 409 }
      );
    }

    const app = await prisma.classroomApp.create({
      data: {
        name,
        slug: rawSlug,
        tagline:
          String(body.tagline ?? "").trim() ||
          "Interactive AI-powered English learning portal",
        logoPath:
          String(body.logoPath ?? "").trim() || "/images/logos/little-bees.svg",
        accentColor: String(body.accentColor ?? "#22c55e").trim() || "#22c55e",
      },
    });

    return NextResponse.json({ app }, { status: 201 });
  } catch (err) {
    console.error("Create app error:", err);
    return NextResponse.json({ error: "Failed to create classroom." }, { status: 500 });
  }
}
