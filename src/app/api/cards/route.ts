import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { catalogWrite } from "@/lib/catalog-write";
import { parseAuthenticatedBody, parseSearchParams } from "@/lib/api-auth";
import { sanitizeUrl, sanitizeString } from "@/lib/validation";
import { createCardSchema, paginationSchema, cardFilterSchema } from "@/lib/schemas";

// GET /api/cards - List cards with optional filters and pagination
export async function GET(request: NextRequest) {
  const hasPageParam = request.nextUrl.searchParams.has("page") || request.nextUrl.searchParams.has("limit");

  // Parse filters
  const { data: filters, error: filterError } = parseSearchParams(request, cardFilterSchema);
  if (filterError) return filterError;

  const where: Record<string, unknown> = {};

  if (filters.bank && filters.bank !== "all") {
    where.bankId = filters.bank;
  }
  if (filters.type && filters.type !== "all") {
    where.type = filters.type;
  }
  if (filters.network && filters.network !== "all") {
    where.network = { contains: filters.network };
  }
  if (filters.search && filters.search.trim()) {
    const search = filters.search.trim();
    where.OR = [
      { name: { contains: search } },
      { nameEn: { contains: search } },
      { code: { contains: search } },
      { note: { contains: search } },
      { bankId: { contains: search } },
      { bank: { shortName: { contains: search } } },
      { bank: { name: { contains: search } } },
      { bank: { localName: { contains: search } } },
    ];
  }

  let orderBy: Record<string, string> = { order: "asc" };
  if (filters.sort === "newest") orderBy = { date: "desc" };
  else if (filters.sort === "oldest") orderBy = { date: "asc" };
  else if (filters.sort === "name") orderBy = { name: "asc" };
  else if (filters.sort === "type") orderBy = { type: "asc" };

  try {
    // No pagination params → return all records
    if (!hasPageParam) {
      const cards = await prisma.card.findMany({
        where,
        orderBy: [orderBy, { id: "asc" }],
        include: { bank: true },
      });
      return NextResponse.json(cards);
    }

    // With pagination params → return paginated result
    const { data: pageParams, error: pageError } = parseSearchParams(request, paginationSchema);
    if (pageError) return pageError;

    const skip = (pageParams.page - 1) * pageParams.limit;
    const [cards, total] = await Promise.all([
      prisma.card.findMany({
        where,
        orderBy: [orderBy, { id: "asc" }],
        include: { bank: true },
        skip,
        take: pageParams.limit,
      }),
      prisma.card.count({ where }),
    ]);
    return NextResponse.json({
      data: cards,
      total,
      page: pageParams.page,
      pageSize: pageParams.limit,
      totalPages: Math.ceil(total / pageParams.limit),
    });
  } catch (e) {
    console.error("[GET /api/cards]", e);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/cards - Create a new card
export async function POST(request: NextRequest) {
  const { data: body, error: bodyError } = await parseAuthenticatedBody(request, createCardSchema);
  if (bodyError) return bodyError;

  const { bankId } = body;

  try {
    return await catalogWrite(request, async tx => {
      const bank = await tx.bank.findUnique({ where: { bankId }, select: { id: true } });
      if (!bank) return NextResponse.json({ error: "Bank not found" }, { status: 400 });
      const last = await tx.card.aggregate({ where: { bankId }, _max: { order: true } });
      const card = await tx.card.create({
        data: {
          order: (last._max.order ?? -1) + 1,
          name: sanitizeString(body.name, 100),
          nameEn: sanitizeString(body.nameEn, 100),
          bankId,
          type: body.type,
          network: sanitizeString(body.network, 50),
          status: body.status,
          date: sanitizeString(body.date, 10),
          bin: sanitizeString(body.bin, 20),
          code: sanitizeString(body.code, 50),
          note: sanitizeString(body.note, 200),
          imageUrl: sanitizeUrl(body.imageUrl),
          imageUrlBack: sanitizeUrl(body.imageUrlBack || ""),
          cardLayout: body.cardLayout,
          alt: sanitizeString(body.alt, 200),
          showDateOnBack: !!body.showDateOnBack,
          showBinOnBack: !!body.showBinOnBack,
          showNoteOnBack: !!body.showNoteOnBack,
        },
        include: { bank: true },
      });
      return NextResponse.json(card, { status: 201 });
    });
  } catch (e) {
    console.error("[POST /api/cards]", e);
    return NextResponse.json({ error: "Failed to create card" }, { status: 500 });
  }
}
