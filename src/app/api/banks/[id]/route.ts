import { NextRequest, NextResponse } from "next/server";
import { nextVersion, versionChanged } from "@/lib/record-version";
import { catalogWrite } from "@/lib/catalog-write";
import { prisma } from "@/lib/prisma";
import { requireAuth, parseAuthenticatedBody } from "@/lib/api-auth";
import { sanitizeUrl, sanitizeString, sanitizeColor, sanitizeCssSize, parseId } from "@/lib/validation";
import { updateBankSchema } from "@/lib/schemas";

// GET /api/banks/[id] - Get a single bank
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
    const bank = await prisma.bank.findUnique({
      where: { id },
      include: { cards: true },
    });

    if (!bank) {
      return NextResponse.json({ error: "Bank not found" }, { status: 404 });
    }

    return NextResponse.json(bank);
  } catch (e) {
    console.error("[GET /api/banks/:id]", e);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// PUT /api/banks/[id] - Update a bank
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (id === null) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 404 });
  }
  const { data: body, error: bodyError } = await parseAuthenticatedBody(request, updateBankSchema);
  if (bodyError) return bodyError;

  try {
    return await catalogWrite(request, async tx => {
      const current = await tx.bank.findUniqueOrThrow({ where: { id }, select: { updatedAt: true } });
      if (versionChanged(request, current)) {
        return NextResponse.json({ error: "Bank changed. Reload before saving." }, { status: 409 });
      }
      const bank = await tx.bank.update({
        where: { id },
        data: {
          updatedAt: Object.keys(body).length ? nextVersion(current) : undefined,
          shortName: body.shortName !== undefined ? sanitizeString(body.shortName, 20) : undefined,
          name: body.name !== undefined ? sanitizeString(body.name, 100) : undefined,
          localName: body.localName !== undefined ? sanitizeString(body.localName, 100) : undefined,
          logo: body.logo !== undefined ? sanitizeUrl(body.logo) : undefined,
          logoHeight: body.logoHeight !== undefined ? sanitizeCssSize(body.logoHeight) : undefined,
          color: body.color !== undefined ? sanitizeColor(body.color) : undefined,
        },
      });
      return NextResponse.json(bank);
    });
  } catch (error: unknown) {
    if (error && typeof error === "object" && "code" in error && (error as Record<string, unknown>).code === "P2025") {
      return NextResponse.json({ error: "Bank not found" }, { status: 404 });
    }
    console.error("[PUT /api/banks/:id]", error);
    return NextResponse.json({ error: "Failed to update bank" }, { status: 500 });
  }
}

// DELETE /api/banks/[id] - Delete a bank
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
      const bank = await tx.bank.findUnique({
        where: { id },
        select: { updatedAt: true, _count: { select: { cards: true } } },
      });
      if (!bank) return NextResponse.json({ error: "Bank not found" }, { status: 404 });
      if (versionChanged(request, bank)) {
        return NextResponse.json({ error: "Bank changed. Reload before deleting." }, { status: 409 });
      }
      if (bank._count.cards > 0) {
        return NextResponse.json({ error: "Cannot delete bank with existing cards" }, { status: 400 });
      }
      await tx.bank.delete({ where: { id } });
      return NextResponse.json({ ok: true, message: "Bank deleted" });
    });
  } catch (e) {
    console.error("[DELETE /api/banks/:id]", e);
    return NextResponse.json({ error: "Failed to delete bank" }, { status: 500 });
  }
}
