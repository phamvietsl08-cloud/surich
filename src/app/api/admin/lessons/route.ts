import { NextResponse } from "next/server";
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

    const title = String(body.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "Lesson title is required." }, { status: 400 });
    }

    const subtitle = String(body.subtitle ?? "").trim();
    const icon = String(body.icon ?? "/images/logos/little-bees.svg").trim() || "/images/logos/little-bees.svg";
    const isPublished = body.isPublished !== false;

    const existingCount = await prisma.lesson.count({ where: { appId } });
    const sortOrder =
      typeof body.sortOrder === "number" && body.sortOrder > 0
        ? body.sortOrder
        : existingCount + 1;

    const wordsInput = Array.isArray(body.words) ? body.words : [];
    const linksInput = Array.isArray(body.externalLinks) ? body.externalLinks : [];

    const lesson = await prisma.lesson.create({
      data: {
        appId,
        title,
        subtitle,
        icon,
        sortOrder,
        isPublished,
        words: {
          create: wordsInput
            .filter((w: { text?: string }) => w?.text?.trim())
            .map((w: { text: string; phonetic?: string; image?: string }, idx: number) => ({
              text: w.text.trim(),
              phonetic: String(w.phonetic ?? "").trim(),
              image: String(w.image ?? "").trim() || "/images/logos/little-bees.svg",
              sortOrder: idx + 1,
            })),
        },
        externalLinks: {
          create: linksInput
            .filter((l: { url?: string }) => l?.url?.trim())
            .map((l: { label?: string; url: string }, idx: number) => ({
              label: String(l.label ?? "").trim(),
              url: l.url.trim(),
              sortOrder: idx + 1,
            })),
        },
      },
      include: { words: true, externalLinks: true },
    });

    return NextResponse.json({ lesson }, { status: 201 });
  } catch (err) {
    console.error("Create lesson error:", err);
    return NextResponse.json({ error: "Failed to create lesson." }, { status: 500 });
  }
}
