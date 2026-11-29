import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "little-k-lms",
    timestamp: new Date().toISOString(),
  });
}
