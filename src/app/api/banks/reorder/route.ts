import { NextRequest, NextResponse } from "next/server";
import { catalogWrite } from "@/lib/catalog-write";
import { parseAuthenticatedBody } from "@/lib/api-auth";
import { reorderSchema } from "@/lib/schemas";
import { canReorder, nextVersion } from "@/lib/record-version";

// PATCH /api/banks/reorder - Reorder banks
export async function PATCH(request: NextRequest) {
  const { data: body, error: bodyError } = await parseAuthenticatedBody(request, reorderSchema);
  if (bodyError) return bodyError;

  const { orderedIds, previousIds } = body;

  try {
    return await catalogWrite(request, async tx => {
      const rows = await tx.bank.findMany({
        select: { id: true, order: true, updatedAt: true },
        orderBy: [{ order: "asc" }, { id: "asc" }],
      });
      if (!canReorder(rows, orderedIds, previousIds)) {
        return NextResponse.json({ error: "The bank list changed. Reload and try again." }, { status: 409 });
      }
      const byId = new Map(rows.map(row => [row.id, row]));
      for (const [order, id] of orderedIds.entries()) {
        const row = byId.get(id)!;
        if (row.order === order) continue;
        await tx.bank.update({ where: { id }, data: { order, updatedAt: nextVersion(row) } });
      }
      return NextResponse.json({ ok: true, message: "Banks reordered" });
    });
  } catch (e) {
    console.error("[PATCH /api/banks/reorder]", e);
    return NextResponse.json({ error: "Reorder failed" }, { status: 500 });
  }
}
