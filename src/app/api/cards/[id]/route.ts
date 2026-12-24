import { NextRequest, NextResponse } from "next/server";
import { nextVersion, versionChanged } from "@/lib/record-version";
import { catalogWrite } from "@/lib/catalog-write";
import { prisma } from "@/lib/prisma";
import { requireAuth, parseAuthenticatedBody } from "@/lib/api-auth";
import { sanitizeUrl, sanitizeString, parseId } from "@/lib/validation";
import { updateCardSchema } from "@/lib/schemas";

// GET /api/cards/[id] - Get a single card
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (id === null) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 404 });
  }
  try {
    const card = await prisma.card.findUnique({
      where: { id },
      include: { bank: true },
    });

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    return NextResponse.json(card);
  } catch (e) {
    console.error("[GET /api/cards/:id]", e);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// PUT /api/cards/[id] - Update a card
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (id === null) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 404 });
  }
  const { data: body, error: bodyError } = await parseAuthenticatedBody(request, updateCardSchema);
  if (bodyError) return bodyError;

  // Only update fields that are provided
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = sanitizeString(body.name, 100);
  if (body.nameEn !== undefined) data.nameEn = sanitizeString(body.nameEn, 100);
  if (body.bankId !== undefined) data.bankId = sanitizeString(body.bankId, 50);
  if (body.type !== undefined) data.type = body.type;
  if (body.network !== undefined) data.network = sanitizeString(body.network, 50);
  if (body.status !== undefined) data.status = body.status;
  if (body.date !== undefined) data.date = sanitizeString(body.date, 10);
  if (body.bin !== undefined) data.bin = sanitizeString(body.bin, 20);
  if (body.code !== undefined) data.code = sanitizeString(body.code, 50);
  if (body.note !== undefined) data.note = sanitizeString(body.note, 200);
  if (body.imageUrl !== undefined) data.imageUrl = sanitizeUrl(body.imageUrl);
  if (body.imageUrlBack !== undefined) data.imageUrlBack = sanitizeUrl(body.imageUrlBack);
  if (body.cardLayout !== undefined) data.cardLayout = body.cardLayout;
  if (body.alt !== undefined) data.alt = sanitizeString(body.alt, 200);
  if (body.showDateOnBack !== undefined) data.showDateOnBack = !!body.showDateOnBack;
  if (body.showBinOnBack !== undefined) data.showBinOnBack = !!body.showBinOnBack;
  if (body.showNoteOnBack !== undefined) data.showNoteOnBack = !!body.showNoteOnBack;

  try {
    return await catalogWrite(request, async tx => {
      const current = await tx.card.findUniqueOrThrow({ where: { id }, select: { bankId: true, updatedAt: true } });
      if (versionChanged(request, current)) {
        return NextResponse.json({ error: "Card changed. Reload before saving." }, { status: 409 });
      }
      if (body.bankId !== undefined && body.bankId !== current.bankId) {
        const bank = await tx.bank.findUnique({ where: { bankId: body.bankId } });
        if (!bank) return NextResponse.json({ error: "Bank not found" }, { status: 400 });
        const last = await tx.card.aggregate({ where: { bankId: body.bankId }, _max: { order: true } });
        data.order = (last._max.order ?? -1) + 1;
      }
      if (Object.keys(data).length) data.updatedAt = nextVersion(current);
      const card = await tx.card.update({ where: { id }, data, include: { bank: true } });
      return NextResponse.json(card);
    });
  } catch (error: unknown) {
    if (error && typeof error === "object" && "code" in error && (error as Record<string, unknown>).code === "P2025") {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
    console.error("[PUT /api/cards/:id]", error);
    return NextResponse.json({ error: "Failed to update card" }, { status: 500 });
  }
}

// DELETE /api/cards/[id] - Delete a card
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (id === null) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 404 });
  }
  try {
    return await catalogWrite(request, async tx => {
      const current = await tx.card.findUniqueOrThrow({ where: { id }, select: { updatedAt: true } });
      if (versionChanged(request, current)) {
        return NextResponse.json({ error: "Card changed. Reload before deleting." }, { status: 409 });
      }
      await tx.card.delete({ where: { id } });
      return NextResponse.json({ ok: true, message: "Card deleted" });
    });
  } catch (error: unknown) {
    if (error && typeof error === "object" && "code" in error && (error as Record<string, unknown>).code === "P2025") {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
    console.error("[DELETE /api/cards/:id]", error);
    return NextResponse.json({ error: "Failed to delete card" }, { status: 500 });
  }
}
