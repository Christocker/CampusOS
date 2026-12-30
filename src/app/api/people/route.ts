import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Names to pick group members from. Emails stay private. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Session expired. Please sign in again." }, { status: 401 });
  const people = await prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return NextResponse.json({ me: user.id, people }, { headers: { "Cache-Control": "no-store" } });
}
