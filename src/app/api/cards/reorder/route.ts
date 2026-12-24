import { NextRequest, NextResponse } from "next/server";
import { catalogWrite } from "@/lib/catalog-write";
import { parseAuthenticatedBody } from "@/lib/api-auth";
import { cardReorderSchema } from "@/lib/schemas";
import { canReorder, nextVersion } from "@/lib/record-version";

// PATCH /api/cards/reorder - Reorder cards within a bank
export async function PATCH(request: NextRequest) {
  const { data: body, error: bodyError } = await parseAuthenticatedBody(request, cardReorderSchema);
  if (bodyError) return bodyError;

  const { orderedIds, previousIds, bankId } = body;

  try {
    return await catalogWrite(request, async tx => {
      const rows = await tx.card.findMany({
        where: { bankId },
        select: { id: true, order: true, updatedAt: true },
        orderBy: [{ order: "asc" }, { id: "asc" }],
      });
      if (!canReorder(rows, orderedIds, previousIds)) {
        return NextResponse.json({ error: "The card list changed. Reload and try again." }, { status: 409 });
      }
      const byId = new Map(rows.map(row => [row.id, row]));
      for (const [order, id] of orderedIds.entries()) {
        const row = byId.get(id)!;
        if (row.order === order) continue;
        await tx.card.update({ where: { id }, data: { order, updatedAt: nextVersion(row) } });
      }
      return NextResponse.json({ ok: true, message: "Cards reordered" });
    });
  } catch (e) {
    console.error("[PATCH /api/cards/reorder]", e);
    return NextResponse.json({ error: "Reorder failed" }, { status: 500 });
  }
}
