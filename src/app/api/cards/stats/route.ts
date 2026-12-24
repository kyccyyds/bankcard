import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/cards/stats - Get card statistics
export async function GET() {
  try {
    const [totalCards, bankCount, creditCount] = await Promise.all([
      prisma.card.count(),
      prisma.bank.count(),
      prisma.card.count({ where: { type: "credit" } }),
    ]);

    return NextResponse.json({
      totalCards,
      bankCount,
      creditCount,
      debitCount: totalCards - creditCount,
    });
  } catch (e) {
    console.error("[GET /api/cards/stats]", e);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
