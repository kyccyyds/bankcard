import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { catalogWrite } from "@/lib/catalog-write";
import { parseAuthenticatedBody, parseSearchParams } from "@/lib/api-auth";
import { sanitizeUrl, sanitizeString, sanitizeColor, sanitizeCssSize } from "@/lib/validation";
import { createBankSchema, paginationSchema } from "@/lib/schemas";

// GET /api/banks - List all banks with optional pagination
export async function GET(request: NextRequest) {
  const hasPageParam = request.nextUrl.searchParams.has("page") || request.nextUrl.searchParams.has("limit");

  try {
    // No pagination params → return all records
    if (!hasPageParam) {
      const banks = await prisma.bank.findMany({
        include: { _count: { select: { cards: true } } },
        orderBy: [{ order: "asc" }, { id: "asc" }],
      });
      return NextResponse.json(banks);
    }

    // With pagination params → return paginated result
    const { data: pageParams, error: pageError } = parseSearchParams(request, paginationSchema);
    if (pageError) return pageError;

    const skip = (pageParams.page - 1) * pageParams.limit;
    const [banks, total] = await Promise.all([
      prisma.bank.findMany({
        include: { _count: { select: { cards: true } } },
        orderBy: [{ order: "asc" }, { id: "asc" }],
        skip,
        take: pageParams.limit,
      }),
      prisma.bank.count(),
    ]);
    return NextResponse.json({
      data: banks,
      total,
      page: pageParams.page,
      pageSize: pageParams.limit,
      totalPages: Math.ceil(total / pageParams.limit),
    });
  } catch (e) {
    console.error("[GET /api/banks]", e);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/banks - Create a new bank
export async function POST(request: NextRequest) {
  const { data: body, error: bodyError } = await parseAuthenticatedBody(request, createBankSchema);
  if (bodyError) return bodyError;

  const { bankId } = body;

  try {
    return await catalogWrite(request, async tx => {
      const existing = await tx.bank.findUnique({ where: { bankId }, select: { id: true } });
      if (existing) return NextResponse.json({ error: "Bank ID already exists" }, { status: 400 });
      const last = await tx.bank.aggregate({ _max: { order: true } });
      const bank = await tx.bank.create({
        data: {
          order: (last._max.order ?? -1) + 1,
          bankId,
          shortName: sanitizeString(body.shortName, 20),
          name: sanitizeString(body.name, 100),
          localName: sanitizeString(body.localName, 100),
          logo: sanitizeUrl(body.logo || ""),
          logoHeight: sanitizeCssSize(body.logoHeight),
          color: sanitizeColor(body.color),
        },
      });
      return NextResponse.json(bank, { status: 201 });
    });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      return NextResponse.json({ error: "Bank ID already exists" }, { status: 400 });
    }
    console.error("[POST /api/banks]", e);
    return NextResponse.json({ error: "Failed to create bank" }, { status: 500 });
  }
}
