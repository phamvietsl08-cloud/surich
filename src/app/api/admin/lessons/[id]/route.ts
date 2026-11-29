import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "SUPERADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.lesson.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }
  if (session.role !== "SUPERADMIN" && existing.appId !== session.appId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const title = String(body.title ?? existing.title).trim();
    const subtitle = String(body.subtitle ?? existing.subtitle).trim();
    const icon = String(body.icon ?? existing.icon).trim() || existing.icon;
    const sortOrder =
      typeof body.sortOrder === "number" ? body.sortOrder : existing.sortOrder;
    const isPublished =
      typeof body.isPublished === "boolean" ? body.isPublished : existing.isPublished;

    const wordsInput = Array.isArray(body.words) ? body.words : null;
    const linksInput = Array.isArray(body.externalLinks) ? body.externalLinks : null;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.lesson.update({
        where: { id },
        data: { title, subtitle, icon, sortOrder, isPublished },
      });

      if (wordsInput !== null) {
        await tx.word.deleteMany({ where: { lessonId: id } });
        const validWords = wordsInput.filter((w: { text?: string }) => w?.text?.trim());
        if (validWords.length > 0) {
          await tx.word.createMany({
            data: validWords.map(
              (w: { text: string; phonetic?: string; image?: string }, idx: number) => ({
                lessonId: id,
                text: w.text.trim(),
                phonetic: String(w.phonetic ?? "").trim(),
                image: String(w.image ?? "").trim() || "/images/logos/little-bees.svg",
                sortOrder: idx + 1,
              })
            ),
          });
        }
      }

      if (linksInput !== null) {
        await tx.externalLink.deleteMany({ where: { lessonId: id } });
        const validLinks = linksInput.filter((l: { url?: string }) => l?.url?.trim());
        if (validLinks.length > 0) {
          await tx.externalLink.createMany({
            data: validLinks.map(
              (l: { label?: string; url: string }, idx: number) => ({
                lessonId: id,
                label: String(l.label ?? "").trim(),
                url: l.url.trim(),
                sortOrder: idx + 1,
              })
            ),
          });
        }
      }

      return tx.lesson.findUnique({
        where: { id },
        include: {
          words: { orderBy: { sortOrder: "asc" } },
          externalLinks: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    return NextResponse.json({ lesson: updated });
  } catch (err) {
    console.error("Update lesson error:", err);
    return NextResponse.json({ error: "Failed to update lesson." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "SUPERADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.lesson.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }
  if (session.role !== "SUPERADMIN" && existing.appId !== session.appId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.lesson.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
