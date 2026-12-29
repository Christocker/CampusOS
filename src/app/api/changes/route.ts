import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Returns a value that changes whenever app data is written, so open pages
 * know when to refresh. Reads Postgres's own per-table write counters, which
 * is cheap and needs no triggers. Counters can lag a write by a few seconds.
 */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [row] = await prisma.$queryRaw<{ version: string }[]>`
    SELECT COALESCE(SUM(n_tup_ins + n_tup_upd + n_tup_del), 0)::text AS version
    FROM pg_stat_user_tables
    WHERE schemaname = 'public' AND relname <> '_prisma_migrations'`;
  return NextResponse.json(
    { version: row?.version ?? "0" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
